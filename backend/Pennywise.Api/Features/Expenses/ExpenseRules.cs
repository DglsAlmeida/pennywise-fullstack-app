using System.Globalization;

namespace Pennywise.Api.Features.Expenses;

public record ExpenseInput(string? Description, string? Category, string? Date, decimal? Amount);

public static class ExpenseRules
{
    public const string DescriptionMessage = "Description must be 1 to 120 characters";
    public const string AmountMessage = "Amount must be between 0.01 and 1,000,000 with at most 2 decimals";
    public const string DateMessage = "Date must be a valid calendar date";
    public const string CategoryMessage = "Category must be one of the five allowed categories";

    public static Dictionary<string, string[]> Validate(ExpenseInput input, IReadOnlySet<string> categories)
    {
        var errors = new Dictionary<string, string[]>(StringComparer.OrdinalIgnoreCase);

        var description = input.Description?.Trim() ?? string.Empty;
        if (description.Length is < 1 or > 120)
        {
            errors["description"] = [DescriptionMessage];
        }

        if (!TryParseAmount(input.Amount))
        {
            errors["amount"] = [AmountMessage];
        }

        if (!TryParseDate(input.Date, out _))
        {
            errors["date"] = [DateMessage];
        }

        if (input.Category is null || !categories.Contains(input.Category))
        {
            errors["category"] = [CategoryMessage];
        }

        return errors;
    }

    public static bool TryParseAmount(decimal? amount)
    {
        if (amount is null)
        {
            return false;
        }

        var value = amount.Value;
        if (value < 0.01m || value > 1_000_000m)
        {
            return false;
        }

        return value * 100m == decimal.Truncate(value * 100m);
    }

    public static bool TryParseDate(string? value, out DateOnly date)
    {
        date = default;
        if (string.IsNullOrWhiteSpace(value))
        {
            return false;
        }

        return DateOnly.TryParseExact(
            value,
            "yyyy-MM-dd",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out date);
    }
}
