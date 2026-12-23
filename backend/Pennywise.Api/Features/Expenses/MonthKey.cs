using System.Globalization;

namespace Pennywise.Api.Features.Expenses;

public static class MonthKey
{
    public static bool TryParse(string? value, out string month, out DateOnly monthStart)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            var now = DateOnly.FromDateTime(DateTime.UtcNow);
            monthStart = new DateOnly(now.Year, now.Month, 1);
            month = $"{now.Year:D4}-{now.Month:D2}";
            return true;
        }

        month = value;
        monthStart = default;

        if (value.Length != 7 || value[4] != '-')
        {
            return false;
        }

        if (!int.TryParse(value[..4], NumberStyles.None, CultureInfo.InvariantCulture, out var year)
            || !int.TryParse(value[5..], NumberStyles.None, CultureInfo.InvariantCulture, out var monthNumber))
        {
            return false;
        }

        if (year < 1 || monthNumber < 1 || monthNumber > 12)
        {
            return false;
        }

        monthStart = new DateOnly(year, monthNumber, 1);
        return true;
    }

    public static (DateOnly Start, DateOnly End) Bounds(DateOnly monthStart) =>
        (monthStart, monthStart.AddMonths(1));
}
