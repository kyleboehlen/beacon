using Common.Models;
using Controllers;
using E2e;
using Email;
using Features.HealthCheck.Services;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .ConfigureApiBehaviorOptions(options =>
    {
        // Funnel ModelState validation errors through BeaconResponse so the frontend sees one consistent shape
        options.InvalidModelStateResponseFactory = context =>
        {
            var errors = context.ModelState.Values
                .SelectMany(entry => entry.Errors)
                .Select(error => new BeaconError { Code = ErrorCode.InvalidRequest, Message = error.ErrorMessage })
                .ToArray();

            var response = new BeaconResponse<object>
            {
                Success = false,
                Payload = null!,
                Errors = errors
            };

            return new BadRequestObjectResult(response);
        };
    });
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddOpenApi();

// Configure CORS
var allowedOrigins = builder.Configuration.GetSection("AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyMethod()
            .AllowAnyHeader()
            .AllowCredentials();
    });
});

// DI
builder.Services.AddScoped<HealthCheckService>();
builder.Services.AddScoped<EmailService>();
builder.Services.AddScoped<Features.Game.Services.GameService>();
builder.Services.AddScoped<Features.Rules.Services.RulesService>();
builder.Services.AddScoped<E2eDatabaseService>();

var connectionString = builder.Configuration.GetConnectionString("MongoDB");

if (string.IsNullOrEmpty(connectionString))
{
    connectionString = Environment.GetEnvironmentVariable("MONGODB_CONNECTION_STRING");
}

if (builder.Environment.IsDevelopment())
{
    builder.Services.AddSingleton<IMongoClient>(serviceProvider =>
    {
        var clientSettings = MongoClientSettings.FromConnectionString(connectionString);
        clientSettings.ApplicationName = "beacon";
        return new MongoClient(clientSettings);
    });
}
else
{
    builder.Services.AddSingleton<IMongoClient>(serviceProvider => { return new MongoClient(connectionString); });
}

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<IMongoDatabase>(serviceProvider =>
{
    var client = serviceProvider.GetRequiredService<IMongoClient>();
    var databaseName = E2eDatabase.DatabaseNameFor(
        serviceProvider.GetRequiredService<IHostEnvironment>(),
        serviceProvider.GetRequiredService<IConfiguration>(),
        serviceProvider.GetRequiredService<IHttpContextAccessor>().HttpContext);
    return client.GetDatabase(databaseName);
});

var app = builder.Build();

// Scalar API Reference
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

if (app.Environment.IsProduction())
{
    app.UseHttpsRedirection();
}

// Rejections are 200s, so a cache can't tell them from a normal page (docs/adr/0004-coded-errors-in-beacon-response.md)
app.Use((context, next) =>
{
    if (context.Request.Path.StartsWithSegments("/api"))
    {
        context.Response.Headers.CacheControl = "no-store";
    }

    return next(context);
});

app.UseCors();

app.UseAuthorization();

app.MapControllers();

app.Run();

// Lets the tests host the app with WebApplicationFactory<Program>
public partial class Program;