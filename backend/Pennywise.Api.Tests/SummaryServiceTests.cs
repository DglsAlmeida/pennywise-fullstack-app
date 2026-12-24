using Pennywise.Api.Data;
using Pennywise.Api.Features.Expenses;

namespace Pennywise.Api.Tests;

public class SummaryServiceTests
{
    private static readonly List<Category> Categories =
    [
        new() { Name = "Housing", Color = "#7B4400", SortOrder = 1 },
        new() { Name = "Groceries", Color = "#37675A", SortOrder = 2 },
        new() { Name = "Dining", Color = "#005878", SortOrder = 3 },
        new() { Name = "Transit", Color = "#857466", SortOrder = 4 },
        new() { Name = "Utilities", Color = "#C88138", SortOrder = 5 },
    ];

    [Fact(DisplayName = "PW-39 summary computes totals, remaining, top category and per-category percentages")]
    public void Summary_ComputesTotalsAndBreakdown()
    {
        var expenses = new List<Expense>
        {
            new() { Id = 1, Description = "Rent", Category = "Housing", Date = new DateOnly(2026, 12, 1), AmountCents = 125_000 },
            new() { Id = 2, Description = "Market", Category = "Groceries", Date = new DateOnly(2026, 12, 22), AmountCents = 8_420 },
        };

        var summary = SummaryService.Compute("2026-12", expenses, 300_000, Categories);

        Assert.Equal("2026-12", summary.Month);
        Assert.Equal(1334.20m, summary.TotalSpent);
        Assert.Equal(2, summary.TransactionCount);
        Assert.Equal(3000.00m, summary.Budget);
        Assert.Equal(1665.80m, summary.Remaining);
        Assert.NotNull(summary.TopCategory);
        Assert.Equal("Housing", summary.TopCategory!.Name);
        Assert.Equal(1250.00m, summary.TopCategory.Amount);
        Assert.Equal(94, summary.TopCategory.Percentage);
        Assert.Collection(
            summary.Categories,
            first =>
            {
                Assert.Equal("Housing", first.Name);
                Assert.Equal("#7B4400", first.Color);
                Assert.Equal(1250.00m, first.Amount);
                Assert.Equal(94, first.Percentage);
            },
            second =>
            {
                Assert.Equal("Groceries", second.Name);
                Assert.Equal("#37675A", second.Color);
                Assert.Equal(84.20m, second.Amount);
                Assert.Equal(6, second.Percentage);
            });
    }

    [Fact(DisplayName = "PW-39 summary handles a month total above int.MaxValue cents")]
    public void Summary_TotalAboveIntRangeDoesNotOverflow()
    {
        var expenses = Enumerable.Range(1, 22)
            .Select(i => new Expense
            {
                Id = i,
                Description = $"Expense {i}",
                Category = "Utilities",
                Date = new DateOnly(2026, 12, 1),
                AmountCents = 100_000_000,
            })
            .ToList();

        var summary = SummaryService.Compute("2026-12", expenses, 300_000, Categories);

        Assert.Equal(22_000_000.00m, summary.TotalSpent);
        Assert.Equal(22, summary.TransactionCount);
        Assert.Equal(-21_997_000.00m, summary.Remaining);
        Assert.NotNull(summary.TopCategory);
        Assert.Equal("Utilities", summary.TopCategory!.Name);
        Assert.Equal(22_000_000.00m, summary.TopCategory.Amount);
        Assert.Equal(100, summary.TopCategory.Percentage);
        var row = Assert.Single(summary.Categories);
        Assert.Equal("Utilities", row.Name);
        Assert.Equal(22_000_000.00m, row.Amount);
        Assert.Equal(100, row.Percentage);
    }

    [Fact(DisplayName = "PW-47 top category ties resolve alphabetically by category name")]
    public void Summary_TopCategoryTieResolvesAlphabetically()
    {
        var expenses = new List<Expense>
        {
            new() { Id = 1, Description = "Train", Category = "Transit", Date = new DateOnly(2026, 12, 2), AmountCents = 10_000 },
            new() { Id = 2, Description = "Dinner", Category = "Dining", Date = new DateOnly(2026, 12, 3), AmountCents = 10_000 },
        };

        var summary = SummaryService.Compute("2026-12", expenses, 300_000, Categories);

        Assert.NotNull(summary.TopCategory);
        Assert.Equal("Dining", summary.TopCategory!.Name);
        Assert.Equal(50, summary.TopCategory.Percentage);
        Assert.Equal(["Dining", "Transit"], summary.Categories.Select(c => c.Name));
    }

    [Fact(DisplayName = "PW-46 empty month summary has zero totals, no top category and no category rows")]
    public void Summary_EmptyMonthReturnsZeros()
    {
        var summary = SummaryService.Compute("2026-11", [], 300_000, Categories);

        Assert.Equal(0m, summary.TotalSpent);
        Assert.Equal(0, summary.TransactionCount);
        Assert.Equal(3000.00m, summary.Budget);
        Assert.Equal(3000.00m, summary.Remaining);
        Assert.Null(summary.TopCategory);
        Assert.Empty(summary.Categories);
    }

    [Fact(DisplayName = "PW-31 category percentage rounds half up to a whole number")]
    public void Percent_RoundsHalfUp()
    {
        Assert.Equal(13, SummaryService.PercentHalfUp(1, 8));
        Assert.Equal(38, SummaryService.PercentHalfUp(3, 8));
        Assert.Equal(33, SummaryService.PercentHalfUp(1, 3));
        Assert.Equal(67, SummaryService.PercentHalfUp(2, 3));
        Assert.Equal(1, SummaryService.PercentHalfUp(1, 200));
        Assert.Equal(0, SummaryService.PercentHalfUp(1, 0));
    }
}
