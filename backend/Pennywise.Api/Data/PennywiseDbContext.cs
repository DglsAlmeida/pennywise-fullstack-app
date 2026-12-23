using Microsoft.EntityFrameworkCore;

namespace Pennywise.Api.Data;

public class PennywiseDbContext(DbContextOptions<PennywiseDbContext> options) : DbContext(options)
{
    public DbSet<Expense> Expenses => Set<Expense>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<MonthlyBudget> Budgets => Set<MonthlyBudget>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Category>(entity =>
        {
            entity.HasKey(c => c.Name);
            entity.Property(c => c.Name).HasMaxLength(40);
            entity.Property(c => c.Color).HasMaxLength(7);
        });

        modelBuilder.Entity<Expense>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Description).IsRequired().HasMaxLength(120);
            entity.Property(e => e.Category).IsRequired().HasMaxLength(40);
            entity.HasOne<Category>()
                .WithMany()
                .HasForeignKey(e => e.Category)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasIndex(e => e.Date);
        });

        modelBuilder.Entity<MonthlyBudget>(entity =>
        {
            entity.HasKey(b => b.Month);
            entity.Property(b => b.Month).HasMaxLength(7);
        });
    }
}
