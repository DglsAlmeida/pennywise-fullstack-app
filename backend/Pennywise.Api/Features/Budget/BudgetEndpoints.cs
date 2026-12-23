using Microsoft.EntityFrameworkCore;
using Pennywise.Api.Data;
using Pennywise.Api.Features.Expenses;

namespace Pennywise.Api.Features.Budget;

public record BudgetDto(string Month, decimal Amount);

public static class BudgetEndpoints
{
    public static void MapBudgetEndpoints(this WebApplication app)
    {
        app.MapGet("/api/budget/{month}", async (string month, PennywiseDbContext db) =>
        {
            if (!MonthKey.TryParse(month, out var monthKey, out _))
            {
                return ExpenseEndpoints.InvalidMonth();
            }

            var budget = await db.Budgets.AsNoTracking().FirstOrDefaultAsync(b => b.Month == monthKey);
            var amountCents = budget?.AmountCents ?? SeedData.DefaultBudgetCents;

            return Results.Ok(new BudgetDto(monthKey, amountCents / 100m));
        });
    }
}
