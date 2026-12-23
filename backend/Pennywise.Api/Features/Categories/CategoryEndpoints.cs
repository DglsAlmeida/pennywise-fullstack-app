using Microsoft.EntityFrameworkCore;
using Pennywise.Api.Data;

namespace Pennywise.Api.Features.Categories;

public record CategoryDto(string Name, string Color);

public static class CategoryEndpoints
{
    public static void MapCategoryEndpoints(this WebApplication app)
    {
        app.MapGet("/api/categories", async (PennywiseDbContext db) =>
        {
            var categories = await db.Categories
                .AsNoTracking()
                .OrderBy(c => c.SortOrder)
                .Select(c => new CategoryDto(c.Name, c.Color))
                .ToListAsync();

            return Results.Ok(categories);
        });
    }
}
