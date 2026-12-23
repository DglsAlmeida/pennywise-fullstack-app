using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Pennywise.Api.Data;

namespace Pennywise.Api.Tests;

public class ExpenseApiTests
{
    private sealed record ExpenseResponse(int Id, string Description, string Category, DateOnly Date, decimal Amount);

    private sealed record CategoryResponse(string Name, string Color);

    private sealed record BudgetResponse(string Month, decimal Amount);

    private sealed record TopCategoryResponse(string Name, decimal Amount, int Percentage);

    private sealed record CategoryTotalResponse(string Name, string Color, decimal Amount, int Percentage);

    private sealed record SummaryResponse(
        string Month,
        decimal TotalSpent,
        int TransactionCount,
        decimal Budget,
        decimal Remaining,
        TopCategoryResponse? TopCategory,
        List<CategoryTotalResponse> Categories);

    [Fact(DisplayName = "PW-35 PUT expenses updates an existing expense and returns 200 with the updated expense")]
    public async Task PutExpense_UpdatesExpense()
    {
        using var host = new TestHost();

        var rows = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-12");
        var target = rows!.Single(r => r.Description == "Trader Joe's Market");

        var response = await host.Client.PutAsJsonAsync($"/api/expenses/{target.Id}", new
        {
            description = "  Trader Joe's Market & Kitchen  ",
            category = "Dining",
            date = "2026-12-18",
            amount = 99.95m,
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var updated = await response.Content.ReadFromJsonAsync<ExpenseResponse>();
        Assert.NotNull(updated);
        Assert.Equal(target.Id, updated!.Id);
        Assert.Equal("Trader Joe's Market & Kitchen", updated.Description);
        Assert.Equal("Dining", updated.Category);
        Assert.Equal(new DateOnly(2026, 12, 18), updated.Date);
        Assert.Equal(99.95m, updated.Amount);

        var afterRows = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-12");
        Assert.Equal(2, afterRows!.Count);
        var reloaded = afterRows!.Single(r => r.Id == target.Id);
        Assert.Equal("Trader Joe's Market & Kitchen", reloaded.Description);
        Assert.Equal(99.95m, reloaded.Amount);

        var summary = await host.Client.GetFromJsonAsync<SummaryResponse>("/api/expenses/summary?month=2026-12");
        Assert.Equal(1349.95m, summary!.TotalSpent);
        Assert.Equal(2, summary.TransactionCount);
    }

    [Fact(DisplayName = "PW-36 DELETE expenses removes an existing expense and returns 204")]
    public async Task DeleteExpense_RemovesExpense()
    {
        using var host = new TestHost();

        var rows = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-12");
        var target = rows!.Single(r => r.Description == "Trader Joe's Market");

        var response = await host.Client.DeleteAsync($"/api/expenses/{target.Id}");
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(0, (await response.Content.ReadAsByteArrayAsync()).Length);

        var afterRows = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-12");
        var remaining = Assert.Single(afterRows!);
        Assert.NotEqual(target.Id, remaining.Id);

        var summary = await host.Client.GetFromJsonAsync<SummaryResponse>("/api/expenses/summary?month=2026-12");
        Assert.Equal(1250m, summary!.TotalSpent);
        Assert.Equal(1, summary.TransactionCount);
    }

    [Fact(DisplayName = "PW-37 PUT and DELETE return 404 ProblemDetails for an unknown expense id")]
    public async Task UpdateOrDeleteMissingExpense_Returns404ProblemDetails()
    {
        using var host = new TestHost();

        var putResponse = await host.Client.PutAsJsonAsync("/api/expenses/99999", new
        {
            description = "Ghost",
            category = "Groceries",
            date = "2026-12-20",
            amount = 10m,
        });
        Assert.Equal(HttpStatusCode.NotFound, putResponse.StatusCode);
        Assert.Contains("application/problem+json", putResponse.Content.Headers.ContentType?.ToString());
        var putBody = await putResponse.Content.ReadAsStringAsync();
        Assert.Contains("Expense not found", putBody);

        var deleteResponse = await host.Client.DeleteAsync("/api/expenses/99999");
        Assert.Equal(HttpStatusCode.NotFound, deleteResponse.StatusCode);
        Assert.Contains("application/problem+json", deleteResponse.Content.Headers.ContentType?.ToString());
        var deleteBody = await deleteResponse.Content.ReadAsStringAsync();
        Assert.Contains("Expense not found", deleteBody);

        var rows = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-12");
        Assert.Equal(2, rows!.Count);
    }

    [Fact(DisplayName = "PW-38 PUT rejects invalid changes with 400 ProblemDetails and leaves the row unchanged")]
    public async Task PutExpense_RejectsInvalidInput()
    {
        using var host = new TestHost();

        var rows = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-12");
        var target = rows!.Single(r => r.Description == "Trader Joe's Market");

        var invalidCases = new (object Payload, string Field, string Message)[]
        {
            (new { description = "", category = "Groceries", date = "2026-12-18", amount = 10m }, "description", "Description must be 1 to 120 characters"),
            (new { description = new string('x', 121), category = "Groceries", date = "2026-12-18", amount = 10m }, "description", "Description must be 1 to 120 characters"),
            (new { description = "Lunch", category = "Groceries", date = "2026-12-18", amount = 0m }, "amount", "Amount must be between 0.01 and 1,000,000 with at most 2 decimals"),
            (new { description = "Lunch", category = "Groceries", date = "2026-12-18", amount = 12.345m }, "amount", "Amount must be between 0.01 and 1,000,000 with at most 2 decimals"),
            (new { description = "Lunch", category = "Groceries", date = "2026-02-30", amount = 10m }, "date", "Date must be a valid calendar date"),
            (new { description = "Lunch", category = "Unknown", date = "2026-12-18", amount = 10m }, "category", "Category must be one of the five allowed categories"),
        };

        foreach (var invalid in invalidCases)
        {
            var response = await host.Client.PutAsJsonAsync($"/api/expenses/{target.Id}", invalid.Payload);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            Assert.Contains("application/problem+json", response.Content.Headers.ContentType?.ToString());
            var body = await response.Content.ReadAsStringAsync();
            Assert.Contains(invalid.Message, body);
            Assert.Contains($"\"{invalid.Field}\"", body);
        }

        var afterRows = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-12");
        Assert.Equal(2, afterRows!.Count);
        var reloaded = afterRows!.Single(r => r.Id == target.Id);
        Assert.Equal("Trader Joe's Market", reloaded.Description);
        Assert.Equal("Groceries", reloaded.Category);
        Assert.Equal(new DateOnly(2026, 12, 22), reloaded.Date);
        Assert.Equal(84.20m, reloaded.Amount);
    }

    [Fact(DisplayName = "PW-34 POST expenses persists a valid expense and returns 201 with its new id")]
    public async Task PostExpense_CreatesExpense()
    {
        using var host = new TestHost();

        var response = await host.Client.PostAsJsonAsync("/api/expenses", new
        {
            description = "Blue Bottle Coffee",
            category = "Dining",
            date = "2026-12-20",
            amount = 14.50m,
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<ExpenseResponse>();
        Assert.NotNull(created);
        Assert.True(created!.Id > 0);
        Assert.Equal("Blue Bottle Coffee", created.Description);
        Assert.Equal("Dining", created.Category);
        Assert.Equal(new DateOnly(2026, 12, 20), created.Date);
        Assert.Equal(14.50m, created.Amount);
        Assert.Equal($"/api/expenses/{created.Id}", response.Headers.Location?.ToString());

        var rows = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-12");
        Assert.NotNull(rows);
        Assert.Equal(3, rows!.Count);
        Assert.Contains(rows!, r => r.Id == created.Id && r.Description == "Blue Bottle Coffee");
    }

    [Fact(DisplayName = "PW-38 POST rejects invalid expenses with 400 ProblemDetails and persists nothing")]
    public async Task PostExpense_RejectsInvalidInput()
    {
        using var host = new TestHost();

        var invalidCases = new (object Payload, string Field, string Message)[]
        {
            (new { description = "", category = "Groceries", date = "2026-12-20", amount = 10m }, "description", "Description must be 1 to 120 characters"),
            (new { description = "   ", category = "Groceries", date = "2026-12-20", amount = 10m }, "description", "Description must be 1 to 120 characters"),
            (new { description = new string('x', 121), category = "Groceries", date = "2026-12-20", amount = 10m }, "description", "Description must be 1 to 120 characters"),
            (new { description = "Lunch", category = "Groceries", date = "2026-12-20", amount = 0m }, "amount", "Amount must be between 0.01 and 1,000,000 with at most 2 decimals"),
            (new { description = "Lunch", category = "Groceries", date = "2026-12-20", amount = -5m }, "amount", "Amount must be between 0.01 and 1,000,000 with at most 2 decimals"),
            (new { description = "Lunch", category = "Groceries", date = "2026-12-20", amount = 1_000_000.01m }, "amount", "Amount must be between 0.01 and 1,000,000 with at most 2 decimals"),
            (new { description = "Lunch", category = "Groceries", date = "2026-12-20", amount = 12.345m }, "amount", "Amount must be between 0.01 and 1,000,000 with at most 2 decimals"),
            (new { description = "Lunch", category = "Groceries", date = "2026-12-20", amount = (decimal?)null }, "amount", "Amount must be between 0.01 and 1,000,000 with at most 2 decimals"),
            (new { description = "Lunch", category = "Groceries", date = "2026-02-30", amount = 10m }, "date", "Date must be a valid calendar date"),
            (new { description = "Lunch", category = "Groceries", date = (string?)null, amount = 10m }, "date", "Date must be a valid calendar date"),
            (new { description = "Lunch", category = "Unknown", date = "2026-12-20", amount = 10m }, "category", "Category must be one of the five allowed categories"),
            (new { description = "Lunch", category = (string?)null, date = "2026-12-20", amount = 10m }, "category", "Category must be one of the five allowed categories"),
        };

        foreach (var invalid in invalidCases)
        {
            var response = await host.Client.PostAsJsonAsync("/api/expenses", invalid.Payload);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            Assert.Contains("application/problem+json", response.Content.Headers.ContentType?.ToString());
            var body = await response.Content.ReadAsStringAsync();
            Assert.Contains(invalid.Message, body);
            Assert.Contains($"\"{invalid.Field}\"", body);
        }

        var rows = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-12");
        Assert.Equal(2, rows!.Count);
    }

    [Fact(DisplayName = "PW-34 POST accepts the boundary amounts 0.01 and 1,000,000")]
    public async Task PostExpense_AcceptsBoundaryAmounts()
    {
        using var host = new TestHost();

        var low = await host.Client.PostAsJsonAsync("/api/expenses", new
        {
            description = "Penny",
            category = "Groceries",
            date = "2026-12-10",
            amount = 0.01m,
        });
        Assert.Equal(HttpStatusCode.Created, low.StatusCode);
        var lowCreated = await low.Content.ReadFromJsonAsync<ExpenseResponse>();
        Assert.Equal(0.01m, lowCreated!.Amount);

        var high = await host.Client.PostAsJsonAsync("/api/expenses", new
        {
            description = "Big ticket",
            category = "Housing",
            date = "2026-12-11",
            amount = 1_000_000m,
        });
        Assert.Equal(HttpStatusCode.Created, high.StatusCode);
        var highCreated = await high.Content.ReadFromJsonAsync<ExpenseResponse>();
        Assert.Equal(1_000_000m, highCreated!.Amount);
    }

    [Fact(DisplayName = "PW-33 GET expenses returns the month rows with id, description, category, date and amount")]
    public async Task GetExpenses_ReturnsMonthRows()
    {
        using var host = new TestHost();

        var rows = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-12");

        Assert.NotNull(rows);
        Assert.Equal(2, rows!.Count);
        Assert.True(rows[0].Id > 0);
        var trader = rows.Single(r => r.Description == "Trader Joe's Market");
        var rent = rows.Single(r => r.Description == "Oakwood Apartment Rent");
        Assert.Equal("Groceries", trader.Category);
        Assert.Equal(new DateOnly(2026, 12, 22), trader.Date);
        Assert.Equal(84.20m, trader.Amount);
        Assert.Equal("Housing", rent.Category);
        Assert.Equal(new DateOnly(2026, 12, 1), rent.Date);
        Assert.Equal(1250.00m, rent.Amount);
        Assert.Equal("Trader Joe's Market", rows[0].Description);
    }

    [Fact(DisplayName = "PW-33 GET expenses rejects an invalid month with 400 ProblemDetails")]
    public async Task GetExpenses_InvalidMonthReturnsProblem()
    {
        using var host = new TestHost();

        var response = await host.Client.GetAsync("/api/expenses?month=2026-13");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        Assert.Contains("Invalid month", body);
        Assert.Contains("application/problem+json", response.Content.Headers.ContentType?.ToString());
    }

    [Fact(DisplayName = "PW-39 GET summary returns stored totals, budget, remaining, top category and per-category rows")]
    public async Task GetSummary_ReturnsStoredTotals()
    {
        using var host = new TestHost();

        var summary = await host.Client.GetFromJsonAsync<SummaryResponse>("/api/expenses/summary?month=2026-12");

        Assert.NotNull(summary);
        Assert.Equal("2026-12", summary!.Month);
        Assert.Equal(1334.20m, summary.TotalSpent);
        Assert.Equal(2, summary.TransactionCount);
        Assert.Equal(3000.00m, summary.Budget);
        Assert.Equal(1665.80m, summary.Remaining);
        Assert.NotNull(summary.TopCategory);
        Assert.Equal("Housing", summary.TopCategory!.Name);
        Assert.Equal(1250.00m, summary.TopCategory.Amount);
        Assert.Equal(94, summary.TopCategory.Percentage);
        Assert.Equal(2, summary.Categories.Count);
        Assert.Equal("Housing", summary.Categories[0].Name);
        Assert.Equal("#7B4400", summary.Categories[0].Color);
        Assert.Equal(1250.00m, summary.Categories[0].Amount);
        Assert.Equal(94, summary.Categories[0].Percentage);
        Assert.Equal("Groceries", summary.Categories[1].Name);
        Assert.Equal("#37675A", summary.Categories[1].Color);
        Assert.Equal(84.20m, summary.Categories[1].Amount);
        Assert.Equal(6, summary.Categories[1].Percentage);
    }

    [Fact(DisplayName = "PW-40 GET categories returns the five seeded categories with colors")]
    public async Task GetCategories_ReturnsFiveCategories()
    {
        using var host = new TestHost();

        var categories = await host.Client.GetFromJsonAsync<List<CategoryResponse>>("/api/categories");

        Assert.NotNull(categories);
        Assert.Equal(5, categories!.Count);
        Assert.Equal(
            ["Housing", "Groceries", "Dining", "Transit", "Utilities"],
            categories.Select(c => c.Name));
        Assert.Equal(
            ["#7B4400", "#37675A", "#005878", "#857466", "#C88138"],
            categories.Select(c => c.Color));
    }

    [Fact(DisplayName = "PW-41 expenses and stored budgets survive an API restart over the same SQLite file")]
    public async Task Restart_PersistsExpensesBudgetsAndCategories()
    {
        using var host = new TestHost();

        var firstRead = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-12");
        Assert.Equal(2, firstRead!.Count);

        host.Seed(db =>
        {
            db.Expenses.Add(new Expense
            {
                Description = "Persisted Coffee",
                Category = "Dining",
                Date = new DateOnly(2026, 11, 5),
                AmountCents = 4_50,
            });
            db.Budgets.Add(new MonthlyBudget { Month = "2026-11", AmountCents = 123_456 });
            db.SaveChanges();
        });

        host.Restart();

        var persisted = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-11");
        Assert.NotNull(persisted);
        Assert.Single(persisted!);
        Assert.Equal("Persisted Coffee", persisted![0].Description);
        Assert.Equal(4.50m, persisted[0].Amount);

        var budget = await host.Client.GetFromJsonAsync<BudgetResponse>("/api/budget/2026-11");
        Assert.Equal(new BudgetResponse("2026-11", 1234.56m), budget);

        var categories = await host.Client.GetFromJsonAsync<List<CategoryResponse>>("/api/categories");
        Assert.Equal(5, categories!.Count);
    }

    [Fact(DisplayName = "PW-42 an empty database seeds five categories, the default budget and exactly two expenses")]
    public async Task EmptyDatabase_SeedsExpectedRows()
    {
        using var host = new TestHost();

        var categories = await host.Client.GetFromJsonAsync<List<CategoryResponse>>("/api/categories");
        Assert.Equal(5, categories!.Count);

        var budget = await host.Client.GetFromJsonAsync<BudgetResponse>("/api/budget/2026-12");
        Assert.Equal(new BudgetResponse("2026-12", 3000.00m), budget);

        var rows = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-12");
        Assert.NotNull(rows);
        Assert.Equal(2, rows!.Count);
        var trader = rows.Single(r => r.Description == "Trader Joe's Market");
        Assert.Equal("Groceries", trader.Category);
        Assert.Equal(new DateOnly(2026, 12, 22), trader.Date);
        Assert.Equal(84.20m, trader.Amount);
        var rent = rows.Single(r => r.Description == "Oakwood Apartment Rent");
        Assert.Equal("Housing", rent.Category);
        Assert.Equal(new DateOnly(2026, 12, 1), rent.Date);
        Assert.Equal(1250.00m, rent.Amount);
    }

    [Fact(DisplayName = "PW-43 GET budget returns 3000.00 when no budget is stored for the month")]
    public async Task GetBudget_FallsBackToDefault()
    {
        using var host = new TestHost();

        var budget = await host.Client.GetFromJsonAsync<BudgetResponse>("/api/budget/2025-03");

        Assert.Equal(new BudgetResponse("2025-03", 3000.00m), budget);
    }

    [Fact(DisplayName = "PW-46 summary for a month with no expenses returns zeros and the month's budget")]
    public async Task Summary_EmptyMonthUsesStoredBudget()
    {
        using var host = new TestHost();
        host.Seed(db =>
        {
            db.Budgets.Add(new MonthlyBudget { Month = "2026-11", AmountCents = 150_000 });
            db.SaveChanges();
        });

        var summary = await host.Client.GetFromJsonAsync<SummaryResponse>("/api/expenses/summary?month=2026-11");

        Assert.NotNull(summary);
        Assert.Equal(0m, summary!.TotalSpent);
        Assert.Equal(0, summary.TransactionCount);
        Assert.Equal(1500.00m, summary.Budget);
        Assert.Equal(1500.00m, summary.Remaining);
        Assert.Null(summary.TopCategory);
        Assert.Empty(summary.Categories);
    }

    [Fact(DisplayName = "PW-47 top category tie in the API resolves alphabetically by category name")]
    public async Task Summary_TopCategoryTieResolvesAlphabetically()
    {
        using var host = new TestHost();
        host.Seed(db =>
        {
            db.Expenses.AddRange(
                new Expense
                {
                    Description = "Train pass",
                    Category = "Transit",
                    Date = new DateOnly(2026, 11, 4),
                    AmountCents = 10_000,
                },
                new Expense
                {
                    Description = "Dinner",
                    Category = "Dining",
                    Date = new DateOnly(2026, 11, 5),
                    AmountCents = 10_000,
                });
            db.SaveChanges();
        });

        var summary = await host.Client.GetFromJsonAsync<SummaryResponse>("/api/expenses/summary?month=2026-11");

        Assert.NotNull(summary);
        Assert.NotNull(summary!.TopCategory);
        Assert.Equal("Dining", summary.TopCategory!.Name);
        Assert.Equal(10_000 / 100m, summary.TopCategory.Amount);
        Assert.Equal(50, summary.TopCategory.Percentage);
    }

    [Fact(DisplayName = "PW-48 month query includes only expenses whose date falls in that calendar month")]
    public async Task MonthQuery_ScopesToCalendarMonth()
    {
        using var host = new TestHost();
        host.Seed(db =>
        {
            db.Expenses.AddRange(
                new Expense
                {
                    Description = "November last day",
                    Category = "Dining",
                    Date = new DateOnly(2026, 11, 30),
                    AmountCents = 1_000,
                },
                new Expense
                {
                    Description = "December first day",
                    Category = "Dining",
                    Date = new DateOnly(2026, 12, 1),
                    AmountCents = 2_000,
                },
                new Expense
                {
                    Description = "January first day",
                    Category = "Dining",
                    Date = new DateOnly(2027, 1, 1),
                    AmountCents = 3_000,
                });
            db.SaveChanges();
        });

        var rows = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses?month=2026-12");
        Assert.NotNull(rows);
        Assert.DoesNotContain(rows!, r => r.Description == "November last day");
        Assert.DoesNotContain(rows!, r => r.Description == "January first day");
        Assert.Contains(rows!, r => r.Description == "December first day");

        var summary = await host.Client.GetFromJsonAsync<SummaryResponse>("/api/expenses/summary?month=2026-12");
        Assert.Equal(3, summary!.TransactionCount);
        Assert.Equal(1334.20m + 20.00m, summary.TotalSpent);
    }

    [Fact(DisplayName = "PW-49 missing month defaults to the current UTC month")]
    public async Task MissingMonth_UsesCurrentUtcMonth()
    {
        using var host = new TestHost();
        var now = DateTime.UtcNow;
        var currentMonthDate = new DateOnly(now.Year, now.Month, 15);
        var previousMonthDate = currentMonthDate.AddMonths(-1);
        host.Seed(db =>
        {
            db.Expenses.AddRange(
                new Expense
                {
                    Description = "Current UTC month row",
                    Category = "Dining",
                    Date = currentMonthDate,
                    AmountCents = 1_234,
                },
                new Expense
                {
                    Description = "Previous UTC month row",
                    Category = "Dining",
                    Date = previousMonthDate,
                    AmountCents = 4_321,
                });
            db.SaveChanges();
        });

        var rows = await host.Client.GetFromJsonAsync<List<ExpenseResponse>>("/api/expenses");
        Assert.NotNull(rows);
        Assert.Contains(rows!, r => r.Description == "Current UTC month row");
        Assert.DoesNotContain(rows!, r => r.Description == "Previous UTC month row");

        var expectedMonth = $"{now.Year:D4}-{now.Month:D2}";
        var summary = await host.Client.GetFromJsonAsync<SummaryResponse>("/api/expenses/summary");
        Assert.Equal(expectedMonth, summary!.Month);
        Assert.True(summary.TransactionCount >= 1);
    }
}
