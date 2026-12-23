using System.Net;
using System.Net.Http.Json;

namespace Pennywise.Api.Tests;

public class BudgetApiTests
{
    private sealed record BudgetResponse(string Month, decimal Amount);

    private sealed record SummaryResponse(
        string Month,
        decimal TotalSpent,
        int TransactionCount,
        decimal Budget,
        decimal Remaining);

    [Fact(DisplayName = "PW-44 PUT budget stores the amount, returns it, and the summary uses it")]
    public async Task PutBudget_StoresAmountAndSummaryUsesIt()
    {
        using var host = new TestHost();

        var response = await host.Client.PutAsJsonAsync("/api/budget/2026-12", new { amount = 2500.00m });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var stored = await response.Content.ReadFromJsonAsync<BudgetResponse>();
        Assert.Equal(new BudgetResponse("2026-12", 2500.00m), stored);

        var fetched = await host.Client.GetFromJsonAsync<BudgetResponse>("/api/budget/2026-12");
        Assert.Equal(new BudgetResponse("2026-12", 2500.00m), fetched);

        var summary = await host.Client.GetFromJsonAsync<SummaryResponse>("/api/expenses/summary?month=2026-12");
        Assert.Equal(2500.00m, summary!.Budget);
        Assert.Equal(1165.80m, summary.Remaining);
        Assert.Equal(1334.20m, summary.TotalSpent);

        host.Restart();
        var persisted = await host.Client.GetFromJsonAsync<BudgetResponse>("/api/budget/2026-12");
        Assert.Equal(new BudgetResponse("2026-12", 2500.00m), persisted);
        var persistedSummary = await host.Client.GetFromJsonAsync<SummaryResponse>("/api/expenses/summary?month=2026-12");
        Assert.Equal(2500.00m, persistedSummary!.Budget);
    }

    [Fact(DisplayName = "PW-44 PUT budget on an empty month stores and returns the amount")]
    public async Task PutBudget_EmptyMonthStoresAmount()
    {
        using var host = new TestHost();

        var response = await host.Client.PutAsJsonAsync("/api/budget/2026-11", new { amount = 1500.50m });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(
            new BudgetResponse("2026-11", 1500.50m),
            await response.Content.ReadFromJsonAsync<BudgetResponse>());

        var summary = await host.Client.GetFromJsonAsync<SummaryResponse>("/api/expenses/summary?month=2026-11");
        Assert.Equal(0m, summary!.TotalSpent);
        Assert.Equal(0, summary.TransactionCount);
        Assert.Equal(1500.50m, summary.Budget);
        Assert.Equal(1500.50m, summary.Remaining);
    }

    [Fact(DisplayName = "PW-44 PUT budget accepts the boundary amounts 0.01 and 1,000,000")]
    public async Task PutBudget_AcceptsBoundaryAmounts()
    {
        using var host = new TestHost();

        var low = await host.Client.PutAsJsonAsync("/api/budget/2026-10", new { amount = 0.01m });
        Assert.Equal(HttpStatusCode.OK, low.StatusCode);
        Assert.Equal(
            new BudgetResponse("2026-10", 0.01m),
            await low.Content.ReadFromJsonAsync<BudgetResponse>());

        var high = await host.Client.PutAsJsonAsync("/api/budget/2026-09", new { amount = 1_000_000m });
        Assert.Equal(HttpStatusCode.OK, high.StatusCode);
        Assert.Equal(
            new BudgetResponse("2026-09", 1_000_000m),
            await high.Content.ReadFromJsonAsync<BudgetResponse>());
    }

    [Fact(DisplayName = "PW-45 PUT budget rejects invalid amounts with 400 ProblemDetails and stores nothing")]
    public async Task PutBudget_RejectsInvalidAmounts()
    {
        using var host = new TestHost();

        var invalidCases = new (object Payload, string AmountText)[]
        {
            (new { amount = 0m }, "0"),
            (new { amount = -100m }, "-100"),
            (new { amount = 1_000_000.01m }, "1000000.01"),
            (new { amount = 12.345m }, "12.345"),
            (new { amount = (decimal?)null }, "null"),
        };

        foreach (var invalid in invalidCases)
        {
            var response = await host.Client.PutAsJsonAsync("/api/budget/2026-12", invalid.Payload);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            Assert.Contains("application/problem+json", response.Content.Headers.ContentType?.ToString());
            var body = await response.Content.ReadAsStringAsync();
            Assert.Contains("Amount must be between 0.01 and 1,000,000 with at most 2 decimals", body);
            Assert.Contains("\"amount\"", body);
        }

        var budget = await host.Client.GetFromJsonAsync<BudgetResponse>("/api/budget/2026-12");
        Assert.Equal(new BudgetResponse("2026-12", 3000.00m), budget);

        var other = await host.Client.GetFromJsonAsync<BudgetResponse>("/api/budget/2026-11");
        Assert.Equal(new BudgetResponse("2026-11", 3000.00m), other);
    }

    [Fact(DisplayName = "PW-45 PUT budget rejects an invalid month with 400 ProblemDetails")]
    public async Task PutBudget_RejectsInvalidMonth()
    {
        using var host = new TestHost();

        var response = await host.Client.PutAsJsonAsync("/api/budget/2026-13", new { amount = 100m });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("application/problem+json", response.Content.Headers.ContentType?.ToString());
        var body = await response.Content.ReadAsStringAsync();
        Assert.Contains("Invalid month", body);
    }
}
