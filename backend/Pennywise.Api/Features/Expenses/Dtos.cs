using Microsoft.EntityFrameworkCore;
using Pennywise.Api.Data;

namespace Pennywise.Api.Features.Expenses;

public record ExpenseDto(int Id, string Description, string Category, DateOnly Date, decimal Amount);

public record TopCategoryDto(string Name, decimal Amount, int Percentage);

public record CategoryTotalDto(string Name, string Color, decimal Amount, int Percentage);

public record SummaryDto(
    string Month,
    decimal TotalSpent,
    int TransactionCount,
    decimal Budget,
    decimal Remaining,
    TopCategoryDto? TopCategory,
    IReadOnlyList<CategoryTotalDto> Categories);

public static class ExpenseMapping
{
    public static ExpenseDto ToDto(this Expense expense) => new(
        expense.Id,
        expense.Description,
        expense.Category,
        expense.Date,
        expense.AmountCents / 100m);

    public static IQueryable<Expense> ForMonth(PennywiseDbContext db, DateOnly monthStart)
    {
        var (start, end) = MonthKey.Bounds(monthStart);
        return db.Expenses.AsNoTracking().Where(e => e.Date >= start && e.Date < end);
    }
}
