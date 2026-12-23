using Microsoft.EntityFrameworkCore;
using Pennywise.Api.Data;
using Pennywise.Api.Features.Budget;
using Pennywise.Api.Features.Categories;
using Pennywise.Api.Features.Expenses;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("Default") ?? "Data Source=pennywise.db";
builder.Services.AddDbContext<PennywiseDbContext>(options => options.UseSqlite(connectionString));
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins("http://localhost:5173").AllowAnyHeader().AllowAnyMethod()));
builder.Services.AddProblemDetails();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<PennywiseDbContext>();
    db.Database.Migrate();
    SeedData.Apply(db);
}

app.UseCors();
app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));
app.MapCategoryEndpoints();
app.MapExpenseEndpoints();
app.MapBudgetEndpoints();
app.Run();

public partial class Program;
