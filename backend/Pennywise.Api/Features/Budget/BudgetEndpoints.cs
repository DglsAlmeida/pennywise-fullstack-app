using Microsoft.EntityFrameworkCore;
using Pennywise.Api.Data;
using Pennywise.Api.Features.Expenses;

namespace Pennywise.Api.Features.Budget;

public record BudgetDto(string Month, decimal Amount);

public record BudgetInput(decimal? Amount);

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

        app.MapPut("/api/budget/{month}", async (string month, BudgetInput input, PennywiseDbContext db) =>
        {
            if (!MonthKey.TryParse(month, out var monthKey, out _))
            {
                return ExpenseEndpoints.InvalidMonth();
            }

            if (!ExpenseRules.TryParseAmount(input.Amount))
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["amount"] = [ExpenseRules.AmountMessage],
                });
            }

            var amountCents = (int)(input.Amount!.Value * 100m);
            var budget = await db.Budgets.FirstOrDefaultAsync(b => b.Month == monthKey);
            if (budget is null)
            {
                db.Budgets.Add(new MonthlyBudget { Month = monthKey, AmountCents = amountCents });
            }
            else
            {
                budget.AmountCents = amountCents;
            }

            await db.SaveChangesAsync();

            return Results.Ok(new BudgetDto(monthKey, amountCents / 100m));
        });
    }
}
