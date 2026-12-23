using Microsoft.EntityFrameworkCore;
using Pennywise.Api.Data;

namespace Pennywise.Api.Features.Expenses;

public static class ExpenseEndpoints
{
    public static IResult InvalidMonth() => Results.Problem(
        statusCode: 400,
        title: "Invalid month",
        detail: "month must be in yyyy-MM format");

    public static IResult NotFound(int id) => Results.Problem(
        statusCode: 404,
        title: "Expense not found",
        detail: $"Expense {id} was not found");

    public static void MapExpenseEndpoints(this WebApplication app)
    {
        app.MapGet("/api/expenses", async (string? month, PennywiseDbContext db) =>
        {
            if (!MonthKey.TryParse(month, out _, out var monthStart))
            {
                return InvalidMonth();
            }

            var expenses = await ExpenseMapping.ForMonth(db, monthStart)
                .OrderByDescending(e => e.Date)
                .ThenByDescending(e => e.Id)
                .ToListAsync();

            return Results.Ok(expenses.Select(e => e.ToDto()).ToList());
        });

        app.MapPost("/api/expenses", async (ExpenseInput input, PennywiseDbContext db) =>
        {
            var categories = (await db.Categories.AsNoTracking().Select(c => c.Name).ToListAsync())
                .ToHashSet(StringComparer.Ordinal);
            var errors = ExpenseRules.Validate(input, categories);
            if (errors.Count > 0)
            {
                return Results.ValidationProblem(errors);
            }

            ExpenseRules.TryParseDate(input.Date, out var date);
            var expense = new Expense
            {
                Description = input.Description!.Trim(),
                Category = input.Category!,
                Date = date,
                AmountCents = (int)(input.Amount!.Value * 100m),
            };

            db.Expenses.Add(expense);
            await db.SaveChangesAsync();

            return Results.Created($"/api/expenses/{expense.Id}", expense.ToDto());
        });

        app.MapPut("/api/expenses/{id:int}", async (int id, ExpenseInput input, PennywiseDbContext db) =>
        {
            var expense = await db.Expenses.FirstOrDefaultAsync(e => e.Id == id);
            if (expense is null)
            {
                return NotFound(id);
            }

            var categories = (await db.Categories.AsNoTracking().Select(c => c.Name).ToListAsync())
                .ToHashSet(StringComparer.Ordinal);
            var errors = ExpenseRules.Validate(input, categories);
            if (errors.Count > 0)
            {
                return Results.ValidationProblem(errors);
            }

            ExpenseRules.TryParseDate(input.Date, out var date);
            expense.Description = input.Description!.Trim();
            expense.Category = input.Category!;
            expense.Date = date;
            expense.AmountCents = (int)(input.Amount!.Value * 100m);
            await db.SaveChangesAsync();

            return Results.Ok(expense.ToDto());
        });

        app.MapDelete("/api/expenses/{id:int}", async (int id, PennywiseDbContext db) =>
        {
            var expense = await db.Expenses.FirstOrDefaultAsync(e => e.Id == id);
            if (expense is null)
            {
                return NotFound(id);
            }

            db.Expenses.Remove(expense);
            await db.SaveChangesAsync();

            return Results.NoContent();
        });

        app.MapGet("/api/expenses/summary", async (string? month, PennywiseDbContext db) =>
        {
            if (!MonthKey.TryParse(month, out var monthKey, out var monthStart))
            {
                return InvalidMonth();
            }

            var expenses = await ExpenseMapping.ForMonth(db, monthStart).ToListAsync();
            var categories = await db.Categories.AsNoTracking().OrderBy(c => c.SortOrder).ToListAsync();
            var budget = await db.Budgets.AsNoTracking().FirstOrDefaultAsync(b => b.Month == monthKey);
            var budgetCents = budget?.AmountCents ?? SeedData.DefaultBudgetCents;

            return Results.Ok(SummaryService.Compute(monthKey, expenses, budgetCents, categories));
        });
    }
}
