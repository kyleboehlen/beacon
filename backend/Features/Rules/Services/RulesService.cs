namespace Features.Rules.Services;

using System.Reflection;
using Common.Models;
using Features.Rules.Models;
using MongoDB.Bson;
using MongoDB.Driver;

public class RulesService(IMongoDatabase database)
{
    private readonly IMongoCollection<RulesConfig> _rulesConfigs = database.GetCollection<RulesConfig>("rulesConfigs");

    public static RulesConfig GetDefaultRulesConfig()
    {
        return new RulesConfig();
    }

    public async Task<RulesConfig> CreateRulesConfig(RulesConfig rulesConfig)
    {
        var mergedRulesConfig = MergeWithDefaults(rulesConfig);

        var violations = ValidateRuleRelationships(mergedRulesConfig);
        if (violations.Length > 0)
            throw new BeaconException(violations);

        // The server owns the id and timestamps; any the client sent are ignored.
        // An empty id makes Mongo assign a new one, so re-saving a template that already has an id creates a copy.
        mergedRulesConfig.Id = string.Empty;
        mergedRulesConfig.CreatedAt = DateTime.UtcNow;
        mergedRulesConfig.UpdatedAt = mergedRulesConfig.CreatedAt;

        await _rulesConfigs.InsertOneAsync(mergedRulesConfig);
        return mergedRulesConfig;
    }

    // Get, Update and Delete treat a badly formed id as not found: it can't match any config, and MongoDB's driver
    // throws a FormatException if it is used in a query.
    public async Task<RulesConfig?> GetRulesConfigById(string id)
    {
        if (!ObjectId.TryParse(id, out _)) return null;

        var fromDb = await _rulesConfigs.Find(storedRulesConfig => storedRulesConfig.Id == id).FirstOrDefaultAsync();
        if (fromDb == null) return null;
        return MergeWithDefaults(fromDb);
    }

    // Returns the saved config, or null when no config has that id (including one deleted between the find and the replace).
    public async Task<RulesConfig?> UpdateRulesConfig(string id, RulesConfig rulesConfig)
    {
        if (!ObjectId.TryParse(id, out _)) return null;

        // Not found comes before validation: with nothing to update, a rule conflict isn't the real error.
        var stored = await _rulesConfigs.Find(storedRulesConfig => storedRulesConfig.Id == id).FirstOrDefaultAsync();
        if (stored == null) return null;

        var mergedRulesConfig = MergeWithDefaults(rulesConfig);

        var violations = ValidateRuleRelationships(mergedRulesConfig);
        if (violations.Length > 0)
            throw new BeaconException(violations);

        // The route id identifies the config; an id in the body is ignored (Mongo's _id can't change on replace).
        // The server owns the timestamps: createdAt stays as stored, updatedAt is now.
        mergedRulesConfig.Id = id;
        mergedRulesConfig.CreatedAt = stored.CreatedAt;
        mergedRulesConfig.UpdatedAt = DateTime.UtcNow;
        var result = await _rulesConfigs.ReplaceOneAsync(storedRulesConfig => storedRulesConfig.Id == id, mergedRulesConfig);
        return result.MatchedCount > 0 ? mergedRulesConfig : null;
    }

    public async Task<bool> DeleteRulesConfig(string id)
    {
        if (!ObjectId.TryParse(id, out _)) return false;

        var result = await _rulesConfigs.DeleteOneAsync(storedRulesConfig => storedRulesConfig.Id == id);
        return result.DeletedCount > 0;
    }

    // The single place that fills in the code-declared parts of a rules config (rule metadata and relationships)
    // around the values it is given. Used for reads and writes:
    // - Reads: only Value is persisted per rule (Key, Description, Category, etc. are [BsonIgnore]),
    //   so a config loaded from the DB has no code-declared fields until it is merged.
    // - Writes: Create and Update merge the request before validating and saving, so a client cannot
    //   change rule metadata or skip relationship validation by sending its own ruleRelationships.
    // From the input: Id, Status, CreatedAt, UpdatedAt and each rule's Value. On writes, Create and Update then
    // overwrite the id and timestamps (server-owned): Create clears Id so Mongo assigns one, and Update uses the route id.
    // From the defaults: each rule's Key, Description, Category, ReferenceNumber and RulePage, and RuleRelationships.
    // A rule option that is null in the input keeps its default Value.
    // Reflection means new rules added to RulesConfig are picked up automatically with no changes here.
    public static RulesConfig MergeWithDefaults(RulesConfig input)
    {
        var config = GetDefaultRulesConfig();

        config.Id = input.Id;
        config.Status = input.Status;
        config.CreatedAt = input.CreatedAt;
        config.UpdatedAt = input.UpdatedAt;

        var properties = typeof(RulesConfig)
            .GetProperties(BindingFlags.Public | BindingFlags.Instance)
            .Where(property => property.PropertyType == typeof(RulesConfig.RuleOption<bool>));

        foreach (var property in properties)
        {
            if (property.GetValue(input) is not RulesConfig.RuleOption<bool> inputRuleOption) continue;
            ((RulesConfig.RuleOption<bool>)property.GetValue(config)!).Value = inputRuleOption.Value;
        }

        return config;
    }

    private static readonly RuleKey[] UnsupportedRules = [RuleKey.InstantUpgrades];

    // Returns one error per broken rule, so a player sees every problem at once.
    public static BeaconError[] ValidateRuleRelationships(RulesConfig config)
    {
        // Build a lookup from RuleKey → enabled/disabled by parsing each property name as a RuleKey enum value.
        // Properties that don't map to a RuleKey (e.g. Id, Status) are skipped via TryParse.
        var ruleValues = typeof(RulesConfig)
            .GetProperties(BindingFlags.Public | BindingFlags.Instance)
            .Where(property => property.PropertyType == typeof(RulesConfig.RuleOption<bool>))
            .Where(property => Enum.TryParse<RuleKey>(property.Name, out _))
            .ToDictionary(
                property => Enum.Parse<RuleKey>(property.Name),
                property => ((RulesConfig.RuleOption<bool>)property.GetValue(config)!).Value
            );

        var violations = new List<BeaconError>();

        foreach (var ruleKey in UnsupportedRules)
        {
            if (ruleValues.TryGetValue(ruleKey, out var value) && value)
                violations.Add(new BeaconError
                {
                    Code = ErrorCode.RuleNotSupported,
                    Message = $"{ruleKey} is not supported"
                });
        }

        foreach (var relationship in config.RuleRelationships)
        {
            if (!ruleValues.TryGetValue(relationship.Source, out var sourceValue)) continue;
            if (!ruleValues.TryGetValue(relationship.Target, out var targetValue)) continue;

            var isViolated = relationship.Type switch
            {
                RulesConfig.RuleRelationType.Incompatible => sourceValue && targetValue,
                RulesConfig.RuleRelationType.Requires     => sourceValue && !targetValue,
                _                                         => false
            };

            if (!isViolated) continue;

            var message = relationship.Type switch
            {
                RulesConfig.RuleRelationType.Incompatible => $"{relationship.Source} is incompatible with {relationship.Target}",
                RulesConfig.RuleRelationType.Requires     => $"{relationship.Source} requires {relationship.Target} to be enabled",
                _                                         => $"Rule relationship violation: {relationship.Source} -> {relationship.Target}"
            };
            violations.Add(new BeaconError { Code = ErrorCode.RuleRelationshipViolated, Message = message });
        }

        return violations.ToArray();
    }
}