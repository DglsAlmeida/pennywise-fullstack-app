using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Pennywise.Api.Data;

namespace Pennywise.Api.Tests;

public sealed class TestHost : IDisposable
{
    private readonly bool _deleteOnDispose;

    public string DbPath { get; }
    public WebApplicationFactory<Program> Factory { get; private set; }
    public HttpClient Client => Factory.CreateClient();
    public IServiceProvider Services => Factory.Services;

    public TestHost(string? dbPath = null, bool deleteOnDispose = true)
    {
        DbPath = dbPath ?? Path.Combine(Path.GetTempPath(), $"pennywise-test-{Guid.NewGuid():N}.db");
        _deleteOnDispose = deleteOnDispose;
        Factory = CreateFactory(DbPath);
    }

    public static WebApplicationFactory<Program> CreateFactory(string dbPath) =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
            builder.UseSetting("ConnectionStrings:Default", $"Data Source={dbPath}"));

    public void Restart()
    {
        Factory.Dispose();
        Factory = CreateFactory(DbPath);
    }

    public void Seed(Action<PennywiseDbContext> seed)
    {
        using var scope = Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<PennywiseDbContext>();
        seed(context);
    }

    public void Dispose()
    {
        Factory.Dispose();
        if (_deleteOnDispose)
        {
            TryDelete(DbPath);
            TryDelete(DbPath + "-shm");
            TryDelete(DbPath + "-wal");
        }
    }

    private static void TryDelete(string path)
    {
        try
        {
            if (File.Exists(path))
            {
                File.Delete(path);
            }
        }
        catch (IOException)
        {
        }
    }
}
