using System.Text;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
namespace Backend;
// ================ TYPE DEFINITIONS ================

enum UserRole
{
    SystemAdmin,
    SchoolAdmin,
    Guard,
    Teacher
}

enum VisitType
{
    WalkIn,
    PreRegistered
}

enum VisitStatus
{
    In,
    Out
}

record LoginRequest(string Email, string Password = "");
record LoginResponse(Guid UserId, string Role, string AccessToken, bool RequiresMfa = false);
record VerifyMfaRequest(string SessionId, string Code);
record CreateSchoolRequest(string Name, string SchoolAdminName, string SchoolAdminEmail, string SchoolAdminPhone);
record CreateUserRequest(UserRole Role, string Name, string Email, string Phone, bool TwoFactorEnabled);
record PreRegisterVisitorRequest(Guid SchoolId, string FullName, string Phone, string VehicleLicensePlate, string PurposeOfVisit, string HostTeacherName);
record WalkInCheckInRequest(Guid SchoolId, string FullName, string ContactPhoneNumber, string VehicleLicensePlate, string PurposeOfVisit);
record QrCheckInRequest(string QrToken);
record BadgeCheckoutRequest(string BadgeCode);

class MfaSession
{
    public Guid UserId { get; set; }
    public string Code { get; set; } = string.Empty;
    public DateTimeOffset ExpiresAt { get; set; }
}

interface IMfaService
{
    Task SendMfaCodeAsync(string email, string code);
}

class EmailMfaService : IMfaService
{
    private readonly string _provider;
    private readonly string _fromEmail;
    private readonly string _smtpHost;
    private readonly string _smtpPort;

    public EmailMfaService(string provider, string fromEmail, string smtpHost, string smtpPort)
    {
        _provider = provider;
        _fromEmail = fromEmail;
        _smtpHost = smtpHost;
        _smtpPort = smtpPort;
    }

    public async Task SendMfaCodeAsync(string email, string code)
    {
        if (_provider == "demo")
        {
            Console.WriteLine($"[DEMO MFA] Sending code '{code}' to {email}");
            await Task.CompletedTask;
            return;
        }
    }
}

sealed class VamsDbContext(DbContextOptions<VamsDbContext> options) : DbContext(options)
{
    public DbSet<SchoolEntity> Schools => Set<SchoolEntity>();
    public DbSet<UserEntity> Users => Set<UserEntity>();
    public DbSet<VisitorEntity> Visitors => Set<VisitorEntity>();
    public DbSet<VisitEntity> Visits => Set<VisitEntity>();
    public DbSet<ActivityLogEntity> ActivityLogs => Set<ActivityLogEntity>();
    public DbSet<PreRegistrationEntity> PreRegistrations => Set<PreRegistrationEntity>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<UserEntity>().Property(x => x.Role).HasConversion<string>();
        modelBuilder.Entity<VisitEntity>().Property(x => x.VisitType).HasConversion<string>();
        modelBuilder.Entity<VisitEntity>().Property(x => x.Status).HasConversion<string>();

        modelBuilder.Entity<SchoolEntity>().HasIndex(x => x.Name);
        modelBuilder.Entity<UserEntity>().HasIndex(x => new { x.SchoolId, x.Email });
        modelBuilder.Entity<VisitorEntity>().HasIndex(x => new { x.SchoolId, x.FullName, x.Phone });
        modelBuilder.Entity<VisitEntity>().HasIndex(x => new { x.SchoolId, x.Status });
        modelBuilder.Entity<VisitEntity>().HasIndex(x => x.BadgeCode);
        modelBuilder.Entity<PreRegistrationEntity>().HasIndex(x => x.QrToken).IsUnique();
        modelBuilder.Entity<ActivityLogEntity>().HasIndex(x => new { x.SchoolId, x.Timestamp });
    }

    public async Task<VisitorEntity> GetOrCreateVisitorAsync(Guid schoolId, string fullName, string phone, string vehiclePlate)
    {
        var normalizedName = fullName.Trim();
        var normalizedPhone = phone.Trim();
        var normalizedPlate = vehiclePlate.Trim();

        var existing = await Visitors.FirstOrDefaultAsync(v =>
            v.SchoolId == schoolId &&
            v.FullName == normalizedName &&
            v.Phone == normalizedPhone);

        if (existing is not null)
        {
            existing.VehicleLicensePlate = normalizedPlate;
            return existing;
        }

        var visitor = new VisitorEntity
        {
            Id = Guid.NewGuid(),
            SchoolId = schoolId,
            FullName = normalizedName,
            Phone = normalizedPhone,
            VehicleLicensePlate = normalizedPlate
        };
        Visitors.Add(visitor);
        return visitor;
    }
}

sealed class SchoolEntity
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public bool Active { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public string CreatedByEmail { get; set; } = string.Empty;
}

sealed class UserEntity
{
    public Guid Id { get; set; }
    public Guid SchoolId { get; set; }
    public UserRole Role { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public bool Active { get; set; }
    public bool TwoFactorEnabled { get; set; }
    public string? MfaCode { get; set; }
}

sealed class VisitorEntity
{
    public Guid Id { get; set; }
    public Guid SchoolId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string VehicleLicensePlate { get; set; } = string.Empty;
}

sealed class VisitEntity
{
    public Guid Id { get; set; }
    public Guid SchoolId { get; set; }
    public Guid VisitorId { get; set; }
    public VisitType VisitType { get; set; }
    public string Purpose { get; set; } = string.Empty;
    public string? HostTeacherName { get; set; }
    public string? QrToken { get; set; }
    public DateTimeOffset CheckedInAt { get; set; }
    public DateTimeOffset? CheckedOutAt { get; set; }
    public VisitStatus Status { get; set; }
    public string BadgeCode { get; set; } = string.Empty;
}

sealed class ActivityLogEntity
{
    public Guid Id { get; set; }
    public Guid SchoolId { get; set; }
    public Guid ActorUserId { get; set; }
    public string Action { get; set; } = string.Empty;
    public string EntityType { get; set; } = string.Empty;
    public string EntityId { get; set; } = string.Empty;
    public string Details { get; set; } = string.Empty;
    public DateTimeOffset Timestamp { get; set; }
}

sealed class PreRegistrationEntity
{
    public Guid Id { get; set; }
    public Guid SchoolId { get; set; }
    public Guid VisitorId { get; set; }
    public string Purpose { get; set; } = string.Empty;
    public string HostTeacherName { get; set; } = string.Empty;
    public string QrToken { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; }
}

static class SeedData
{
    public static string GenerateMfaCode()
    {
        return Random.Shared.Next(100000, 999999).ToString();
    }

    public static async Task InitializeAsync(VamsDbContext db)
    {
        var systemAdminExists = await db.Users.AnyAsync(u => u.Role == UserRole.SystemAdmin && u.Email == "superadmin@krogvams.com");
        
        if (!systemAdminExists)
        {
            var systemSchoolId = Guid.NewGuid();
            var systemSchool = new SchoolEntity
            {
                Id = systemSchoolId,
                Name = "KROG VAMS System",
                Active = true,
                CreatedAt = DateTimeOffset.UtcNow,
                CreatedByEmail = "system@krog-vams.local"
            };
            db.Schools.Add(systemSchool);
            
            db.Users.Add(new UserEntity
            {
                Id = Guid.NewGuid(),
                SchoolId = systemSchoolId,
                Role = UserRole.SystemAdmin,
                Name = "KROG VAMS Superadmin",
                Email = "superadmin@krogvams.com",
                Phone = "0000000000",
                Active = true,
                TwoFactorEnabled = true
            });
            
            await db.SaveChangesAsync();
        }

        var demoSchoolExists = await db.Schools.AnyAsync(s => s.Name == "Demo School");
        if (demoSchoolExists)
        {
            return;
        }

        var schoolId = Guid.NewGuid();
        var school = new SchoolEntity
        {
            Id = schoolId,
            Name = "Demo School",
            Active = true,
            CreatedAt = DateTimeOffset.UtcNow,
            CreatedByEmail = "superadmin@krogvams.com"
        };
        db.Schools.Add(school);

        var adminId = Guid.NewGuid();
        db.Users.Add(new UserEntity
        {
            Id = adminId,
            SchoolId = schoolId,
            Role = UserRole.SchoolAdmin,
            Name = "Demo School Admin",
            Email = "admin@demo.school",
            Phone = "0700000001",
            Active = true,
            TwoFactorEnabled = true
        });

        var guard1Id = Guid.NewGuid();
        var guard2Id = Guid.NewGuid();
        db.Users.AddRange(
            new UserEntity
            {
                Id = guard1Id,
                SchoolId = schoolId,
                Role = UserRole.Guard,
                Name = "Main Gate Guard",
                Email = "guard1@demo.school",
                Phone = "0700000002",
                Active = true,
                TwoFactorEnabled = true,
                MfaCode = "12345"
            },
            new UserEntity
            {
                Id = guard2Id,
                SchoolId = schoolId,
                Role = UserRole.Guard,
                Name = "Side Gate Guard",
                Email = "guard2@demo.school",
                Phone = "0700000012",
                Active = true,
                TwoFactorEnabled = false
            });

        var teacher1Id = Guid.NewGuid();
        var teacher2Id = Guid.NewGuid();
        db.Users.AddRange(
            new UserEntity
            {
                Id = teacher1Id,
                SchoolId = schoolId,
                Role = UserRole.Teacher,
                Name = "Class A Teacher",
                Email = "teacher1@demo.school",
                Phone = "0700000003",
                Active = true,
                TwoFactorEnabled = false
            },
            new UserEntity
            {
                Id = teacher2Id,
                SchoolId = schoolId,
                Role = UserRole.Teacher,
                Name = "Class B Teacher",
                Email = "teacher2@demo.school",
                Phone = "0700000013",
                Active = true,
                TwoFactorEnabled = false
            });

        var visitor1 = new VisitorEntity
        {
            Id = Guid.NewGuid(),
            SchoolId = schoolId,
            FullName = "John Supplier",
            Phone = "0712345678",
            VehicleLicensePlate = "ABC-1234"
        };
        var visitor2 = new VisitorEntity
        {
            Id = Guid.NewGuid(),
            SchoolId = schoolId,
            FullName = "Jane Contractor",
            Phone = "0712345679",
            VehicleLicensePlate = "XYZ-5678"
        };
        db.Visitors.AddRange(visitor1, visitor2);

        var preReg1 = new PreRegistrationEntity
        {
            Id = Guid.NewGuid(),
            SchoolId = schoolId,
            VisitorId = visitor1.Id,
            Purpose = "Maintenance and Repairs",
            HostTeacherName = "Class A Teacher",
            QrToken = $"qr-{Guid.NewGuid():N}",
            CreatedAt = DateTimeOffset.UtcNow
        };
        db.PreRegistrations.Add(preReg1);

        db.ActivityLogs.Add(new ActivityLogEntity
        {
            Id = Guid.NewGuid(),
            SchoolId = schoolId,
            ActorUserId = Guid.Empty,
            Action = "DEMO_DATA_INITIALIZED",
            EntityType = "School",
            EntityId = schoolId.ToString(),
            Details = "Demo school and sample data created for testing",
            Timestamp = DateTimeOffset.UtcNow
        });

        await db.SaveChangesAsync();
    }
}

// ================ TYPE DEFINITIONS ================

static class ProgramEntry
{
public static async Task Main(string[] args)
{
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();

var allowedOrigins = builder.Configuration.GetSection("AllowedOrigins").Get<string[]>() ?? new[] { "*" };
builder.Services.AddCors(options =>
{
    options.AddPolicy("frontend", policy =>
    {
        if (allowedOrigins.Contains("*"))
        {
            policy.AllowAnyOrigin();
        }
        else
        {
            policy.WithOrigins(allowedOrigins);
        }
        policy.AllowAnyHeader().AllowAnyMethod();
    });
});

var connectionString = builder.Configuration.GetConnectionString("AzureSql")
    ?? builder.Configuration["AZURE_SQL_CONNECTION_STRING"]
    ?? throw new InvalidOperationException("Missing Azure SQL connection string. Set ConnectionStrings:AzureSql or AZURE_SQL_CONNECTION_STRING.");

builder.Services.AddDbContext<VamsDbContext>(options =>
    options.UseSqlServer(connectionString, sql => sql.EnableRetryOnFailure()));

builder.Services.AddSingleton<IMfaService>(sp => new EmailMfaService(
    builder.Configuration["MFA:EmailProvider"] ?? "demo",
    builder.Configuration["MFA:EmailFrom"] ?? "noreply@krogvams.com",
    builder.Configuration["MFA:SmtpHost"] ?? "localhost",
    builder.Configuration["MFA:SmtpPort"] ?? "587"
));

builder.Services.AddMemoryCache();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<VamsDbContext>();
    await db.Database.EnsureCreatedAsync();
    await SeedData.InitializeAsync(db);
}

app.UseCors("frontend");
app.UseHttpsRedirection();

var api = app.MapGroup("/api");

var mfaSessions = new Dictionary<string, MfaSession>();

api.MapPost("/auth/login", async (LoginRequest request, VamsDbContext db, IMfaService mfaService, IMemoryCache cache) =>
{
    var email = request.Email.Trim();
    var user = await db.Users.AsNoTracking()
        .FirstOrDefaultAsync(u => u.Email == email);

    if (user is null)
    {
        return Results.Json(new { message = "Invalid credentials" }, statusCode: StatusCodes.Status401Unauthorized);
    }

    if (!user.TwoFactorEnabled)
    {
        return Results.Ok(new LoginResponse(user.Id, user.Role.ToString(), $"demo-token-{user.Id}", RequiresMfa: false));
    }

    var mfaCode = user.MfaCode ?? SeedData.GenerateMfaCode();
    var sessionId = Guid.NewGuid().ToString();
    
    try
    {
        await mfaService.SendMfaCodeAsync(user.Email, mfaCode);
        cache.Set($"mfa:{sessionId}", new MfaSession { UserId = user.Id, Code = mfaCode, ExpiresAt = DateTimeOffset.UtcNow.AddMinutes(5) }, TimeSpan.FromMinutes(5));
        return Results.Ok(new { requiresMfa = true, sessionId, message = "MFA code sent to email" });
    }
    catch (Exception ex)
    {
        return Results.BadRequest(new { message = $"Failed to send MFA code: {ex.Message}" });
    }
});

api.MapPost("/auth/verify-mfa", async (VerifyMfaRequest request, VamsDbContext db, IMemoryCache cache) =>
{
    if (!cache.TryGetValue($"mfa:{request.SessionId}", out MfaSession? mfaSession) || mfaSession == null)
    {
        return Results.BadRequest(new { message = "Session expired" });
    }

    if (mfaSession.Code != request.Code)
    {
        return Results.BadRequest(new { message = "Invalid code" });
    }

    var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == mfaSession.UserId);
    if (user is null)
    {
        return Results.Unauthorized();
    }

    cache.Remove($"mfa:{request.SessionId}");
    return Results.Ok(new LoginResponse(user.Id, user.Role.ToString(), $"demo-token-{user.Id}", RequiresMfa: false));
});

api.MapGet("/auth/me", (HttpContext context) =>
{
    var authHeader = context.Request.Headers.Authorization.ToString();
    if (string.IsNullOrEmpty(authHeader) || !authHeader.StartsWith("Bearer "))
    {
        return Results.Unauthorized();
    }

    var tokenPart = authHeader.Substring("Bearer ".Length);
    if (tokenPart.StartsWith("demo-token-") && Guid.TryParse(tokenPart.Replace("demo-token-", ""), out var userId))
    {
        return Results.Ok(new { id = userId, message = "Token valid" });
    }

    return Results.Unauthorized();
});

api.MapGet("/schools", async (VamsDbContext db) =>
{
    var schools = await db.Schools.AsNoTracking().OrderBy(x => x.Name).ToListAsync();
    return Results.Ok(schools);
});

api.MapPost("/system-admin/schools", async (CreateSchoolRequest request, VamsDbContext db) =>
{
    var school = new SchoolEntity
    {
        Id = Guid.NewGuid(),
        Name = request.Name.Trim(),
        Active = true,
        CreatedAt = DateTimeOffset.UtcNow,
        CreatedByEmail = request.SchoolAdminEmail.Trim()
    };
    db.Schools.Add(school);

    var admin = new UserEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = school.Id,
        Role = UserRole.SchoolAdmin,
        Name = request.SchoolAdminName.Trim(),
        Email = request.SchoolAdminEmail.Trim(),
        Phone = request.SchoolAdminPhone.Trim(),
        Active = true,
        TwoFactorEnabled = true
    };
    db.Users.Add(admin);

    db.ActivityLogs.Add(new ActivityLogEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = school.Id,
        ActorUserId = Guid.Empty,
        Action = "SCHOOL_CREATED",
        EntityType = "School",
        EntityId = school.Id.ToString(),
        Details = $"School {school.Name} created with admin {admin.Email}",
        Timestamp = DateTimeOffset.UtcNow
    });

    await db.SaveChangesAsync();
    return Results.Created($"/api/schools/{school.Id}", new { school, schoolAdmin = admin });
});

api.MapPost("/schools/{schoolId:guid}/users", async (Guid schoolId, CreateUserRequest request, VamsDbContext db) =>
{
    var schoolExists = await db.Schools.AsNoTracking().AnyAsync(s => s.Id == schoolId);
    if (!schoolExists)
    {
        return Results.NotFound(new { message = "School not found." });
    }

    if (request.Role is UserRole.SystemAdmin or UserRole.SchoolAdmin)
    {
        return Results.BadRequest(new { message = "Use this endpoint to create Guard or Teacher users only." });
    }

    var user = new UserEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = schoolId,
        Role = request.Role,
        Name = request.Name.Trim(),
        Email = request.Email.Trim(),
        Phone = request.Phone.Trim(),
        Active = true,
        TwoFactorEnabled = request.TwoFactorEnabled
    };
    db.Users.Add(user);

    db.ActivityLogs.Add(new ActivityLogEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = schoolId,
        ActorUserId = user.Id,
        Action = "USER_CREATED",
        EntityType = "User",
        EntityId = user.Id.ToString(),
        Details = $"Created {request.Role} user",
        Timestamp = DateTimeOffset.UtcNow
    });

    await db.SaveChangesAsync();
    return Results.Created($"/api/users/{user.Id}", user);
});

api.MapGet("/schools/{schoolId:guid}/users", async (Guid schoolId, VamsDbContext db) =>
{
    var users = await db.Users.AsNoTracking()
        .Where(x => x.SchoolId == schoolId)
        .OrderBy(x => x.Name)
        .ToListAsync();
    return Results.Ok(users);
});

api.MapGet("/schools/{schoolId:guid}/visitors", async (Guid schoolId, VamsDbContext db) =>
{
    var visitors = await db.Visitors.AsNoTracking()
        .Where(x => x.SchoolId == schoolId)
        .OrderBy(x => x.FullName)
        .ToListAsync();
    return Results.Ok(visitors);
});

api.MapPost("/visitors/pre-register", async (PreRegisterVisitorRequest request, VamsDbContext db) =>
{
    var schoolExists = await db.Schools.AsNoTracking().AnyAsync(s => s.Id == request.SchoolId);
    if (!schoolExists)
    {
        return Results.NotFound(new { message = "School not found." });
    }

    var visitor = await db.GetOrCreateVisitorAsync(
        request.SchoolId,
        request.FullName,
        request.Phone,
        request.VehicleLicensePlate);

    var qrToken = $"qr-{Guid.NewGuid():N}";
    var preRegistration = new PreRegistrationEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = request.SchoolId,
        VisitorId = visitor.Id,
        Purpose = request.PurposeOfVisit.Trim(),
        HostTeacherName = request.HostTeacherName.Trim(),
        QrToken = qrToken,
        CreatedAt = DateTimeOffset.UtcNow
    };
    db.PreRegistrations.Add(preRegistration);

    db.ActivityLogs.Add(new ActivityLogEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = request.SchoolId,
        ActorUserId = Guid.Empty,
        Action = "VISITOR_PRE_REGISTERED",
        EntityType = "Visitor",
        EntityId = visitor.Id.ToString(),
        Details = $"QR token issued: {qrToken}",
        Timestamp = DateTimeOffset.UtcNow
    });

    await db.SaveChangesAsync();
    return Results.Ok(preRegistration);
});

api.MapPost("/visitors/walkin-checkin", async (WalkInCheckInRequest request, VamsDbContext db) =>
{
    var schoolExists = await db.Schools.AsNoTracking().AnyAsync(s => s.Id == request.SchoolId);
    if (!schoolExists)
    {
        return Results.NotFound(new { message = "School not found." });
    }

    var visitor = await db.GetOrCreateVisitorAsync(
        request.SchoolId,
        request.FullName,
        request.ContactPhoneNumber,
        request.VehicleLicensePlate);

    var visit = new VisitEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = request.SchoolId,
        VisitorId = visitor.Id,
        VisitType = VisitType.WalkIn,
        Purpose = request.PurposeOfVisit.Trim(),
        CheckedInAt = DateTimeOffset.UtcNow,
        Status = VisitStatus.In,
        BadgeCode = $"badge-{Guid.NewGuid():N}"
    };
    db.Visits.Add(visit);

    db.ActivityLogs.Add(new ActivityLogEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = request.SchoolId,
        ActorUserId = Guid.Empty,
        Action = "VISITOR_CHECKED_IN_WALKIN",
        EntityType = "Visit",
        EntityId = visit.Id.ToString(),
        Details = $"Badge: {visit.BadgeCode}",
        Timestamp = DateTimeOffset.UtcNow
    });

    await db.SaveChangesAsync();
    return Results.Ok(visit);
});

api.MapPost("/visits/qr-checkin", async (QrCheckInRequest request, VamsDbContext db) =>
{
    var qr = request.QrToken.Trim();
    var registration = await db.PreRegistrations.AsNoTracking()
        .FirstOrDefaultAsync(x => x.QrToken == qr);
    if (registration is null)
    {
        return Results.NotFound(new { message = "QR token not recognized." });
    }

    var visit = new VisitEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = registration.SchoolId,
        VisitorId = registration.VisitorId,
        VisitType = VisitType.PreRegistered,
        Purpose = registration.Purpose,
        HostTeacherName = registration.HostTeacherName,
        QrToken = registration.QrToken,
        CheckedInAt = DateTimeOffset.UtcNow,
        Status = VisitStatus.In,
        BadgeCode = $"badge-{Guid.NewGuid():N}"
    };
    db.Visits.Add(visit);

    db.ActivityLogs.Add(new ActivityLogEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = registration.SchoolId,
        ActorUserId = Guid.Empty,
        Action = "VISITOR_CHECKED_IN_QR",
        EntityType = "Visit",
        EntityId = visit.Id.ToString(),
        Details = $"QR: {registration.QrToken}",
        Timestamp = DateTimeOffset.UtcNow
    });

    await db.SaveChangesAsync();
    return Results.Ok(visit);
});

api.MapPost("/visits/badge-checkout", async (BadgeCheckoutRequest request, VamsDbContext db) =>
{
    var badge = request.BadgeCode.Trim();
    var visit = await db.Visits.FirstOrDefaultAsync(x =>
        x.BadgeCode == badge && x.Status == VisitStatus.In);
    if (visit is null)
    {
        return Results.NotFound(new { message = "Active visit for badge not found." });
    }

    visit.CheckedOutAt = DateTimeOffset.UtcNow;
    visit.Status = VisitStatus.Out;

    db.ActivityLogs.Add(new ActivityLogEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = visit.SchoolId,
        ActorUserId = Guid.Empty,
        Action = "VISITOR_CHECKED_OUT",
        EntityType = "Visit",
        EntityId = visit.Id.ToString(),
        Details = $"Badge: {visit.BadgeCode}",
        Timestamp = DateTimeOffset.UtcNow
    });

    await db.SaveChangesAsync();
    return Results.Ok(visit);
});

api.MapGet("/schools/{schoolId:guid}/visits", async (Guid schoolId, VamsDbContext db) =>
{
    var visits = await db.Visits.AsNoTracking()
        .Where(x => x.SchoolId == schoolId)
        .OrderByDescending(x => x.CheckedInAt)
        .ToListAsync();
    return Results.Ok(visits);
});

api.MapGet("/schools/{schoolId:guid}/activity-logs", async (Guid schoolId, VamsDbContext db) =>
{
    var logs = await db.ActivityLogs.AsNoTracking()
        .Where(x => x.SchoolId == schoolId)
        .OrderByDescending(x => x.Timestamp)
        .Take(200)
        .ToListAsync();
    return Results.Ok(logs);
});

app.Run();
}
}
