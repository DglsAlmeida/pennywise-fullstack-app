namespace Pennywise.Api.Data;

public class Category
{
    public required string Name { get; set; }
    public required string Color { get; set; }
    public int SortOrder { get; set; }
}

public class Expense
{
    public int Id { get; set; }
    public required string Description { get; set; }
    public required string Category { get; set; }
    public DateOnly Date { get; set; }
    public int AmountCents { get; set; }
}

public class MonthlyBudget
{
    public required string Month { get; set; }
    public int AmountCents { get; set; }
}
