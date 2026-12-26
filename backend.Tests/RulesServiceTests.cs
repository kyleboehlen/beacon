using System.Reflection;
using Common.Models;
using Features.Rules.Models;
using Features.Rules.Services;

namespace backend.Tests;

public class RulesServiceTests
{
    [Fact]
    public void ValidateRuleRelationships_DefaultConfig_ReturnsNoViolations()
    {
        var config = new RulesConfig();

        var violations = RulesService.ValidateRuleRelationships(config);

        Assert.Empty(violations);
    }

    [Fact]
    public void ValidateRuleRelationships_IncompatibleRulesBothEnabled_ReturnsViolation()
    {
        var config = new RulesConfig();
        config.Replicators.Value = true;
        config.TerraformingNebulae.Value = true;

        var violations = RulesService.ValidateRuleRelationships(config);

        Assert.Single(violations);
        Assert.Equal(ErrorCode.RuleRelationshipViolated, violations[0].Code);
        Assert.Contains("Replicators", violations[0].Message);
        Assert.Contains("TerraformingNebulae", violations[0].Message);
    }

    [Fact]
    public void ValidateRuleRelationships_RequiresRuleViolated_ReturnsViolation()
    {
        var config = new RulesConfig();
        config.SecurityForces.Value = true;

        var violations = RulesService.ValidateRuleRelationships(config);

        Assert.Single(violations);
        Assert.Equal(ErrorCode.RuleRelationshipViolated, violations[0].Code);
        Assert.Contains("SecurityForces", violations[0].Message);
        Assert.Contains("BoardingShips", violations[0].Message);
    }

    [Fact]
    public void ValidateRuleRelationships_UnsupportedRuleEnabled_ReturnsViolation()
    {
        var config = new RulesConfig();
        config.InstantUpgrades.Value = true;

        var violations = RulesService.ValidateRuleRelationships(config);

        Assert.Single(violations);
        Assert.Equal(ErrorCode.RuleNotSupported, violations[0].Code);
        Assert.Contains("InstantUpgrades", violations[0].Message);
    }

    [Fact]
    public void ValidateRuleRelationships_UnsupportedRuleAndIncompatibleRules_ReturnsOneErrorPerBrokenRule()
    {
        var config = new RulesConfig();
        config.InstantUpgrades.Value = true;
        config.Replicators.Value = true;
        config.TerraformingNebulae.Value = true;

        var violations = RulesService.ValidateRuleRelationships(config);

        Assert.Equal(
            ["InstantUpgrades is not supported", "Replicators is incompatible with TerraformingNebulae"],
            violations.Select(violation => violation.Message));
    }

    [Fact]
    public void MergeWithDefaults_InputWithWrongMetadata_KeepsInputValues()
    {
        var input = CreateInputWithWrongMetadata();

        var merged = RulesService.MergeWithDefaults(input);

        Assert.True(merged.Fighters.Value);
        Assert.True(merged.Replicators.Value);
        Assert.False(merged.ShipGroupLimits.Value);
    }

    [Fact]
    public void MergeWithDefaults_EveryRuleEnabledInInput_EnablesEveryRule()
    {
        var input = new RulesConfig();
        var ruleOptionProperties = typeof(RulesConfig)
            .GetProperties(BindingFlags.Public | BindingFlags.Instance)
            .Where(property => property.PropertyType == typeof(RulesConfig.RuleOption<bool>))
            .ToArray();
        foreach (var property in ruleOptionProperties)
            ((RulesConfig.RuleOption<bool>)property.GetValue(input)!).Value = true;

        var merged = RulesService.MergeWithDefaults(input);

        Assert.NotEmpty(ruleOptionProperties);
        foreach (var property in ruleOptionProperties)
            Assert.True(((RulesConfig.RuleOption<bool>)property.GetValue(merged)!).Value, property.Name);
    }

    [Fact]
    public void MergeWithDefaults_InputWithIdentityAndTimestamps_KeepsInputIdentityAndTimestamps()
    {
        var input = CreateInputWithWrongMetadata();

        var merged = RulesService.MergeWithDefaults(input);

        Assert.Equal("507f1f77bcf86cd799439011", merged.Id);
        Assert.Equal(RulesConfig.RulesConfigStatus.Active, merged.Status);
        Assert.Equal(new DateTime(2024, 1, 2, 3, 4, 5, DateTimeKind.Utc), merged.CreatedAt);
        Assert.Equal(new DateTime(2024, 6, 7, 8, 9, 10, DateTimeKind.Utc), merged.UpdatedAt);
    }

    [Fact]
    public void MergeWithDefaults_InputWithWrongKey_UsesDefaultKey()
    {
        var input = CreateInputWithWrongMetadata();

        var merged = RulesService.MergeWithDefaults(input);

        Assert.Equal(RuleKey.Fighters, merged.Fighters.Key);
        Assert.Equal(RuleKey.Replicators, merged.Replicators.Key);
    }

    [Fact]
    public void MergeWithDefaults_InputWithWrongMetadata_UsesDefaultMetadata()
    {
        var input = CreateInputWithWrongMetadata();

        var merged = RulesService.MergeWithDefaults(input);

        Assert.StartsWith("Enabling fighters also enables carriers (CV)", merged.Fighters.Description);
        Assert.Equal(RulesConfig.RuleCategory.Basic, merged.Fighters.Category);
        Assert.Equal("15.0", merged.Fighters.ReferenceNumber);
        Assert.Equal(16, merged.Fighters.RulePage);
        Assert.StartsWith("Enables playing the replicators faction", merged.Replicators.Description);
        Assert.Equal(RulesConfig.RuleCategory.Factions, merged.Replicators.Category);
        Assert.Equal("40.0", merged.Replicators.ReferenceNumber);
        Assert.Equal(39, merged.Replicators.RulePage);
    }

    [Fact]
    public void MergeWithDefaults_InputWithEmptyRuleRelationships_UsesDefaultRuleRelationships()
    {
        var input = CreateInputWithWrongMetadata();

        var merged = RulesService.MergeWithDefaults(input);

        (RuleKey Source, RuleKey Target, RulesConfig.RuleRelationType Type)[] expected =
        [
            (RuleKey.Replicators, RuleKey.TerraformingNebulae, RulesConfig.RuleRelationType.Incompatible),
            (RuleKey.SecurityForces, RuleKey.BoardingShips, RulesConfig.RuleRelationType.Requires),
        ];
        Assert.Equal(
            expected,
            merged.RuleRelationships.Select(relationship => (relationship.Source, relationship.Target, relationship.Type)));
    }

    [Fact]
    public void MergeWithDefaults_InputWithNullRuleOption_KeepsDefaultForThatRule()
    {
        var input = new RulesConfig { ShipGroupLimits = null! };
        input.Mines.Value = true;

        var merged = RulesService.MergeWithDefaults(input);

        Assert.True(merged.ShipGroupLimits.Value);
        Assert.True(merged.Mines.Value);
    }

    private static RulesConfig CreateInputWithWrongMetadata()
    {
        return new RulesConfig
        {
            Id = "507f1f77bcf86cd799439011",
            Status = RulesConfig.RulesConfigStatus.Active,
            CreatedAt = new DateTime(2024, 1, 2, 3, 4, 5, DateTimeKind.Utc),
            UpdatedAt = new DateTime(2024, 6, 7, 8, 9, 10, DateTimeKind.Utc),
            RuleRelationships = [],
            Fighters = new RulesConfig.RuleOption<bool>
            {
                Value = true,
                Key = RuleKey.MsPipelines,
                Description = "Wrong description",
                Category = RulesConfig.RuleCategory.Optional,
                ReferenceNumber = "99.0",
                RulePage = 999
            },
            Replicators = new RulesConfig.RuleOption<bool>
            {
                Value = true,
                Key = RuleKey.Fighters,
                Description = "Wrong description",
                Category = RulesConfig.RuleCategory.Basic,
                ReferenceNumber = "98.0",
                RulePage = 998
            },
            ShipGroupLimits = new RulesConfig.RuleOption<bool>
            {
                Value = false,
                Key = RuleKey.ShipGroupLimits
            },
        };
    }
}