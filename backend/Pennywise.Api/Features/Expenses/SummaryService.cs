using Pennywise.Api.Data;

namespace Pennywise.Api.Features.Expenses;

public static class SummaryService
{
    public static int PercentHalfUp(long part, long whole) =>
        whole <= 0 ? 0 : (int)Math.Round(part * 100m / whole, 0, MidpointRounding.AwayFromZero);

    public static SummaryDto Compute(
        string month,
        IReadOnlyList<Expense> expenses,
        int budgetCents,
        IReadOnlyList<Category> categories)
    {
        var totalCents = expenses.Sum(e => (long)e.AmountCents);
        var colors = categories.ToDictionary(c => c.Name, c => c.Color, StringComparer.Ordinal);

        var totalsByCategory = expenses
            .GroupBy(e => e.Category, StringComparer.Ordinal)
            .Select(g => new { Name = g.Key, AmountCents = g.Sum(e => (long)e.AmountCents) })
            .Where(x => x.AmountCents > 0)
            .OrderByDescending(x => x.AmountCents)
            .ThenBy(x => x.Name, StringComparer.Ordinal)
            .ToList();

        var categoryRows = totalsByCategory
            .Select(x => new CategoryTotalDto(
                x.Name,
                colors.GetValueOrDefault(x.Name, "#857466"),
                x.AmountCents / 100m,
                PercentHalfUp(x.AmountCents, totalCents)))
            .ToList();

        var top = totalsByCategory
            .OrderByDescending(x => x.AmountCents)
            .ThenBy(x => x.Name, StringComparer.Ordinal)
            .FirstOrDefault();

        var topDto = top is null
            ? null
            : new TopCategoryDto(top.Name, top.AmountCents / 100m, PercentHalfUp(top.AmountCents, totalCents));

        return new SummaryDto(
            month,
            totalCents / 100m,
            expenses.Count,
            budgetCents / 100m,
            (budgetCents - totalCents) / 100m,
            topDto,
            categoryRows);
    }
}
