namespace Pennywise.Api.Data;

public static class SeedData
{
    public const int DefaultBudgetCents = 300_000;
    public const string SeedMonth = "2026-12";

    public static readonly (string Name, string Color, int SortOrder)[] Categories =
    [
        ("Housing", "#7B4400", 1),
        ("Groceries", "#37675A", 2),
        ("Dining", "#005878", 3),
        ("Transit", "#857466", 4),
        ("Utilities", "#C88138", 5),
    ];

    public static void Apply(PennywiseDbContext db)
    {
        if (db.Categories.Any())
        {
            return;
        }

        db.Categories.AddRange(Categories.Select(c => new Category
        {
            Name = c.Name,
            Color = c.Color,
            SortOrder = c.SortOrder,
        }));

        db.Budgets.Add(new MonthlyBudget { Month = SeedMonth, AmountCents = DefaultBudgetCents });

        db.Expenses.AddRange(
            new Expense
            {
                Description = "Trader Joe's Market",
                Category = "Groceries",
                Date = new DateOnly(2026, 12, 22),
                AmountCents = 8_420,
            },
            new Expense
            {
                Description = "Oakwood Apartment Rent",
                Category = "Housing",
                Date = new DateOnly(2026, 12, 1),
                AmountCents = 125_000,
            });

        db.SaveChanges();
    }
}
