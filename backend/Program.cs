using System.Text;
using System.Text.Json;
using System.Security.Cryptography;
using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.AspNetCore.Http.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.Authentication.JwtBearer;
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
record LoginResponse(Guid UserId, string Role, string AccessToken, bool RequiresMfa = false, Guid SchoolId = default);
record VerifyMfaRequest(string SessionId, string Code);
record ForgotPasswordRequest(string Email);
record ResetPasswordRequest(string Email, string ResetCode, string NewPassword);
record ChangePasswordRequest(string CurrentPassword, string NewPassword);
record UpdateProfileRequest(string? FullName = null, string? PhoneNumber = null);
record ResendMfaRequest(string Email);
record CreateSchoolRequest(string Name, string SchoolAdminName, string SchoolAdminEmail, string SchoolAdminPhone);
record CreateUserRequest(UserRole Role, string Name, string Email, string Phone, bool TwoFactorEnabled);
record PreRegisterVisitorRequest(Guid SchoolId, string FullName, string Phone, string VehicleLicensePlate, string PurposeOfVisit, string HostTeacherName);
record WalkInCheckInRequest
{
    public Guid schoolId { get; set; }
    public string fullName { get; set; } = string.Empty;
    public string contactPhoneNumber { get; set; } = string.Empty;
    public string? vehicleLicensePlate { get; set; }
    public string purpose { get; set; } = string.Empty;
}

record WalkInCheckInResponse
{
    public string Id { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string VisitorId { get; set; } = string.Empty;
    public string BadgeCode { get; set; } = string.Empty;
    public string Purpose { get; set; } = string.Empty;
    public string CheckedInAt { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
}
record QrCheckInRequest(string QrToken);
record BadgeCheckoutRequest(string BadgeCode);
record OnboardInstitutionRequest(
    string Name,
    string? RegistrationNo = null,
    string? TaxId = null,
    string? SubscriptionTier = null,
    string? BillingContact = null,
    string? PhysicalAddress = null,
    string? OfficialEmail = null,
    string? OfficialPhone = null,
    string? SuperAdminName = null,
    string SuperAdminEmail = "",
    string? SuperAdminPhone = null,
    string? SuperAdminGovtId = null
);
record ChangeInstitutionStatusRequest(string Status);

// ================ IDENTITY SETUP ================

class ApplicationUser : IdentityUser<Guid>
{
    public Guid SchoolId { get; set; }
    public UserRole Role { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string PhoneNumberField { get; set; } = string.Empty;
    public bool Active { get; set; }
    public string? MfaCode { get; set; }
    public string? PasswordResetToken { get; set; }
    public DateTimeOffset? PasswordResetTokenExpiryAt { get; set; }
    public int PasswordResetAttempts { get; set; }
    public DateTimeOffset? LastPasswordResetAttempt { get; set; }
    public DateTimeOffset? LastLoginAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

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

sealed class VamsDbContext(DbContextOptions<VamsDbContext> options) : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>(options)
{
    public DbSet<SchoolEntity> Schools => Set<SchoolEntity>();
    public DbSet<VisitorEntity> Visitors => Set<VisitorEntity>();
    public DbSet<VisitEntity> Visits => Set<VisitEntity>();
    public DbSet<ActivityLogEntity> ActivityLogs => Set<ActivityLogEntity>();
    public DbSet<PreRegistrationEntity> PreRegistrations => Set<PreRegistrationEntity>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        
        modelBuilder.Entity<ApplicationUser>().Property(x => x.Role).HasConversion<string>();
        modelBuilder.Entity<VisitEntity>().Property(x => x.VisitType).HasConversion<string>();
        modelBuilder.Entity<VisitEntity>().Property(x => x.Status).HasConversion<string>();

        modelBuilder.Entity<SchoolEntity>().HasIndex(x => x.Name);
        modelBuilder.Entity<VisitorEntity>().HasIndex(x => new { x.SchoolId, x.FullName, x.Phone });
        modelBuilder.Entity<VisitEntity>().HasIndex(x => new { x.SchoolId, x.Status });
        modelBuilder.Entity<VisitEntity>().HasIndex(x => x.BadgeCode);
        modelBuilder.Entity<PreRegistrationEntity>().HasIndex(x => x.QrToken).IsUnique();
        modelBuilder.Entity<ActivityLogEntity>().HasIndex(x => new { x.SchoolId, x.Timestamp });
    }

    public async Task<VisitorEntity> GetOrCreateVisitorAsync(Guid schoolId, string fullName, string phone, string? vehiclePlate)
    {
        var normalizedName = fullName.Trim();
        var normalizedPhone = phone.Trim();
        var normalizedPlate = (vehiclePlate ?? "").Trim();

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

// ================ JWT SERVICE ================

interface IJwtService
{
    string GenerateToken(ApplicationUser user);
}

class JwtService : IJwtService
{
    private readonly IConfiguration _configuration;

    public JwtService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public string GenerateToken(ApplicationUser user)
    {
        var jwtSecret = _configuration["Jwt:Secret"] ?? throw new InvalidOperationException("JWT Secret not configured");
        var jwtIssuer = _configuration["Jwt:Issuer"] ?? "krog-vams";
        var jwtAudience = _configuration["Jwt:Audience"] ?? "krog-vams-client";
        var jwtExpiryMinutes = int.Parse(_configuration["Jwt:ExpiryMinutes"] ?? "60");

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email ?? ""),
            new Claim("role", user.Role.ToString()),
            new Claim("schoolId", user.SchoolId.ToString()),
            new Claim("name", user.FullName),
            new Claim("mfa", user.TwoFactorEnabled.ToString())
        };

        var token = new JwtSecurityToken(
            issuer: jwtIssuer,
            audience: jwtAudience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(jwtExpiryMinutes),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}

static class SeedData
{
    public static string GenerateMfaCode()
    {
        return Random.Shared.Next(10000, 99999).ToString();
    }

    public static async Task InitializeAsync(VamsDbContext db, UserManager<ApplicationUser> userManager)
    {
        const string defaultPassword = "Password@1";

        // System Admin
        var systemAdminExists = await userManager.FindByEmailAsync("superadmin@krogvams.com");
        if (systemAdminExists == null)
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
            await db.SaveChangesAsync();

            var systemAdmin = new ApplicationUser
            {
                Id = Guid.NewGuid(),
                UserName = "superadmin@krogvams.com",
                Email = "superadmin@krogvams.com",
                SchoolId = systemSchoolId,
                Role = UserRole.SystemAdmin,
                FullName = "KROG VAMS Superadmin",
                PhoneNumber = "0000000000",
                Active = true,
                TwoFactorEnabled = true,
                EmailConfirmed = true,
                MfaCode = "54321"
            };
            await userManager.CreateAsync(systemAdmin, defaultPassword);
        }

        // Demo School
        var demoSchoolExists = await db.Schools.AnyAsync(s => s.Name == "Demo School");
        if (demoSchoolExists) return;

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
        await db.SaveChangesAsync();

        // School Admin
        var admin = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = "admin@demo.school",
            Email = "admin@demo.school",
            SchoolId = schoolId,
            Role = UserRole.SchoolAdmin,
            FullName = "Demo School Admin",
            PhoneNumber = "0700000001",
            Active = true,
            TwoFactorEnabled = true,
            EmailConfirmed = true,
            MfaCode = "23456"
        };
        await userManager.CreateAsync(admin, defaultPassword);

        // Guards
        var guard1 = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = "guard1@demo.school",
            Email = "guard1@demo.school",
            SchoolId = schoolId,
            Role = UserRole.Guard,
            FullName = "Main Gate Guard",
            PhoneNumber = "0700000002",
            Active = true,
            TwoFactorEnabled = true,
            EmailConfirmed = true,
            MfaCode = "12345"
        };
        await userManager.CreateAsync(guard1, defaultPassword);

        var guard2 = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = "guard2@demo.school",
            Email = "guard2@demo.school",
            SchoolId = schoolId,
            Role = UserRole.Guard,
            FullName = "Side Gate Guard",
            PhoneNumber = "0700000012",
            Active = true,
            TwoFactorEnabled = false,
            EmailConfirmed = true
        };
        await userManager.CreateAsync(guard2, defaultPassword);

        // Teachers
        var teacher1 = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = "teacher1@demo.school",
            Email = "teacher1@demo.school",
            SchoolId = schoolId,
            Role = UserRole.Teacher,
            FullName = "Class A Teacher",
            PhoneNumber = "0700000003",
            Active = true,
            TwoFactorEnabled = false,
            EmailConfirmed = true
        };
        await userManager.CreateAsync(teacher1, defaultPassword);

        var teacher2 = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = "teacher2@demo.school",
            Email = "teacher2@demo.school",
            SchoolId = schoolId,
            Role = UserRole.Teacher,
            FullName = "Class B Teacher",
            PhoneNumber = "0700000013",
            Active = true,
            TwoFactorEnabled = false,
            EmailConfirmed = true
        };
        await userManager.CreateAsync(teacher2, defaultPassword);

        // Visitors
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

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? builder.Configuration.GetConnectionString("AzureSql")
    ?? builder.Configuration["AZURE_SQL_CONNECTION_STRING"]
    ?? throw new InvalidOperationException("Missing connection string. Set ConnectionStrings:DefaultConnection for SQLite or ConnectionStrings:AzureSql for production.");

builder.Services.AddDbContext<VamsDbContext>(options =>
{
    if (connectionString.Contains(".db"))
    {
        // SQLite for development
        options.UseSqlite(connectionString);
    }
    else
    {
        // SQL Server for production
        options.UseSqlServer(connectionString, sql => sql.EnableRetryOnFailure());
    }
});

builder.Services.AddSingleton<IMfaService>(sp => new EmailMfaService(
    builder.Configuration["MFA:EmailProvider"] ?? "demo",
    builder.Configuration["MFA:EmailFrom"] ?? "noreply@krogvams.com",
    builder.Configuration["MFA:SmtpHost"] ?? "localhost",
    builder.Configuration["MFA:SmtpPort"] ?? "587"
));

// Configure Identity
builder.Services.AddIdentity<ApplicationUser, IdentityRole<Guid>>(options =>
{
    options.Password.RequireDigit = true;
    options.Password.RequireLowercase = true;
    options.Password.RequireUppercase = true;
    options.Password.RequireNonAlphanumeric = true;
    options.Password.RequiredLength = 8;
    options.User.RequireUniqueEmail = true;
    options.SignIn.RequireConfirmedEmail = false;
})
.AddEntityFrameworkStores<VamsDbContext>()
.AddDefaultTokenProviders();

// Configure JWT
var jwtSecret = builder.Configuration["Jwt:Secret"] ?? Guid.NewGuid().ToString();
var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret));
builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = "Bearer";
        options.DefaultChallengeScheme = "Bearer";
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = key,
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddScoped<IJwtService, JwtService>();

builder.Services.AddMemoryCache();

// Configure JSON to accept camelCase properties from frontend
builder.Services.Configure<Microsoft.AspNetCore.Http.Json.JsonOptions>(options =>
{
    options.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    options.SerializerOptions.PropertyNameCaseInsensitive = true;
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<VamsDbContext>();
    var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
    await db.Database.EnsureCreatedAsync();
    await SeedData.InitializeAsync(db, userManager);
}

app.UseCors("frontend");
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

var api = app.MapGroup("/api");

var mfaSessions = new Dictionary<string, MfaSession>();

api.MapPost("/auth/login", async (LoginRequest request, UserManager<ApplicationUser> userManager, IMfaService mfaService, IJwtService jwtService, IMemoryCache cache) =>
{
    var email = request.Email.Trim();
    var user = await userManager.FindByEmailAsync(email);

    if (user is null || !user.Active)
    {
        return Results.Json(new { message = "Invalid credentials" }, statusCode: StatusCodes.Status401Unauthorized);
    }

    var passwordValid = await userManager.CheckPasswordAsync(user, request.Password);
    if (!passwordValid)
    {
        return Results.Json(new { message = "Invalid credentials" }, statusCode: StatusCodes.Status401Unauthorized);
    }

    if (!user.TwoFactorEnabled)
    {
        var token = jwtService.GenerateToken(user);
        return Results.Ok(new LoginResponse(user.Id, user.Role.ToString(), token, RequiresMfa: false));
    }

    var mfaCode = user.MfaCode ?? SeedData.GenerateMfaCode();
    var sessionId = Guid.NewGuid().ToString();
    
    try
    {
        if (string.IsNullOrEmpty(user.Email))
        {
            return Results.BadRequest(new { message = "User email not configured" });
        }
        await mfaService.SendMfaCodeAsync(user.Email, mfaCode);
        cache.Set($"mfa:{sessionId}", new MfaSession { UserId = user.Id, Code = mfaCode, ExpiresAt = DateTimeOffset.UtcNow.AddMinutes(5) }, TimeSpan.FromMinutes(5));
        return Results.Ok(new { requiresMfa = true, sessionId, message = "MFA code sent to email" });
    }
    catch (Exception ex)
    {
        return Results.BadRequest(new { message = $"Failed to send MFA code: {ex.Message}" });
    }
});

api.MapPost("/auth/verify-mfa", async (VerifyMfaRequest request, UserManager<ApplicationUser> userManager, IJwtService jwtService, IMemoryCache cache) =>
{
    if (!cache.TryGetValue($"mfa:{request.SessionId}", out MfaSession? mfaSession) || mfaSession == null)
    {
        return Results.BadRequest(new { message = "Session expired" });
    }

    if (mfaSession.Code != request.Code)
    {
        return Results.BadRequest(new { message = "Invalid code" });
    }

    var user = await userManager.FindByIdAsync(mfaSession.UserId.ToString());
    if (user is null)
    {
        return Results.Unauthorized();
    }

    cache.Remove($"mfa:{request.SessionId}");
    var token = jwtService.GenerateToken(user);
    return Results.Ok(new LoginResponse(user.Id, user.Role.ToString(), token, RequiresMfa: false, user.SchoolId));
});

api.MapGet("/auth/me", async (HttpContext context, UserManager<ApplicationUser> userManager) =>
{
    var userId = context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
    if (string.IsNullOrEmpty(userId) || !Guid.TryParse(userId, out var userIdGuid))
    {
        return Results.Unauthorized();
    }

    var user = await userManager.FindByIdAsync(userIdGuid.ToString());
    if (user is null || !user.Active)
    {
        return Results.Unauthorized();
    }

    return Results.Ok(new { id = user.Id, email = user.Email, name = user.FullName, role = user.Role.ToString(), schoolId = user.SchoolId });
}).RequireAuthorization();

api.MapGet("/schools", async (VamsDbContext db) =>
{
    var schools = await db.Schools.AsNoTracking().OrderBy(x => x.Name).ToListAsync();
    return Results.Ok(schools);
});

api.MapPost("/system-admin/schools", async (CreateSchoolRequest request, VamsDbContext db, UserManager<ApplicationUser> userManager) =>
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
    await db.SaveChangesAsync();

    var admin = new ApplicationUser
    {
        Id = Guid.NewGuid(),
        UserName = request.SchoolAdminEmail.Trim(),
        Email = request.SchoolAdminEmail.Trim(),
        SchoolId = school.Id,
        Role = UserRole.SchoolAdmin,
        FullName = request.SchoolAdminName.Trim(),
        PhoneNumber = request.SchoolAdminPhone.Trim(),
        Active = true,
        TwoFactorEnabled = true,
        EmailConfirmed = true
    };
    var result = await userManager.CreateAsync(admin, "TempPassword@123");
    if (!result.Succeeded)
    {
        return Results.BadRequest(new { message = "Failed to create school admin", errors = result.Errors });
    }

    db.ActivityLogs.Add(new ActivityLogEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = school.Id,
        ActorUserId = admin.Id,
        Action = "SCHOOL_CREATED",
        EntityType = "School",
        EntityId = school.Id.ToString(),
        Details = $"School {school.Name} created with admin {admin.Email}",
        Timestamp = DateTimeOffset.UtcNow
    });

    await db.SaveChangesAsync();
    return Results.Created($"/api/schools/{school.Id}", new { school.Id, school.Name, schoolAdmin = new { admin.Id, admin.Email, admin.FullName } });
});

api.MapPost("/schools/{schoolId:guid}/users", async (Guid schoolId, CreateUserRequest request, HttpContext context, VamsDbContext db, UserManager<ApplicationUser> userManager) =>
{
    // Authorization: verify caller is authenticated and is a SchoolAdmin for this school
    var userId = context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
    if (string.IsNullOrEmpty(userId) || !Guid.TryParse(userId, out var userIdGuid))
    {
        return Results.Unauthorized();
    }

    var currentUser = await userManager.FindByIdAsync(userIdGuid.ToString());
    if (currentUser is null || !currentUser.Active)
    {
        return Results.Unauthorized();
    }

    // Only SchoolAdmins can add staff to their school
    if (currentUser.Role != UserRole.SchoolAdmin)
    {
        return Results.Json(new { message = "Only school administrators can add staff" }, statusCode: StatusCodes.Status403Forbidden);
    }

    // Verify caller is admin of this specific school
    if (currentUser.SchoolId != schoolId)
    {
        return Results.Json(new { message = "You can only add staff to your own school" }, statusCode: StatusCodes.Status403Forbidden);
    }

    var schoolExists = await db.Schools.AsNoTracking().AnyAsync(s => s.Id == schoolId);
    if (!schoolExists)
    {
        return Results.NotFound(new { message = "School not found." });
    }

    if (request.Role is UserRole.SystemAdmin or UserRole.SchoolAdmin)
    {
        return Results.BadRequest(new { message = "Use this endpoint to create Guard or Teacher users only." });
    }

    var user = new ApplicationUser
    {
        Id = Guid.NewGuid(),
        UserName = request.Email.Trim(),
        Email = request.Email.Trim(),
        SchoolId = schoolId,
        Role = request.Role,
        FullName = request.Name.Trim(),
        PhoneNumber = request.Phone.Trim(),
        Active = true,
        TwoFactorEnabled = request.TwoFactorEnabled,
        EmailConfirmed = true
    };
    var result = await userManager.CreateAsync(user, "TempPassword@123");
    if (!result.Succeeded)
    {
        return Results.BadRequest(new { message = "Failed to create user", errors = result.Errors });
    }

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
    return Results.Created($"/api/users/{user.Id}", new { user.Id, user.Email, user.FullName, role = user.Role.ToString() });
}).RequireAuthorization();

api.MapGet("/schools/{schoolId:guid}/users", async (Guid schoolId, VamsDbContext db) =>
{
    var users = await db.Users.AsNoTracking()
        .Where(x => x.SchoolId == schoolId)
        .OrderBy(x => x.FullName)
        .ToListAsync();
    return Results.Ok(users);
});

api.MapGet("/schools/{schoolId:guid}/visitors", async (Guid schoolId, VamsDbContext db) =>
{
    // Get recent visits with visitor info, ordered by most recent check-in first
    var visitorVisits = (await db.Visits.AsNoTracking()
        .Where(v => v.SchoolId == schoolId)
        .ToListAsync())  // Load into memory first to avoid SQLite DateTimeOffset ordering issue
        .OrderByDescending(v => v.CheckedInAt)
        .Join(
            await db.Visitors.AsNoTracking().ToListAsync(),
            visit => visit.VisitorId,
            visitor => visitor.Id,
            (visit, visitor) => new
            {
                id = visitor.Id.ToString(),
                visitor_name = visitor.FullName,
                visitor_phone = visitor.Phone,
                visitor_type = visit.VisitType == VisitType.WalkIn ? "Contractor" : "Pre-registered",
                purpose = visit.Purpose,
                vehicle_plate = visitor.VehicleLicensePlate,
                status = visit.Status == VisitStatus.In ? "Checked-In" : "Checked-Out",
                checked_in_at = visit.CheckedInAt.ToString("O"),
                badge_code = visit.BadgeCode,
                qr_passkey = ""
            }
        )
        .ToList();
    return Results.Ok(visitorVisits);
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

api.MapPost("/visitors/walkin-checkin", async ([FromBody]WalkInCheckInRequest request, VamsDbContext db) =>
{
    // Debug logging
    Console.WriteLine($"[DEBUG] Incoming request - fullName: '{request.fullName}', contactPhoneNumber: '{request.contactPhoneNumber}', purpose: '{request.purpose}'");
    
    var schoolExists = await db.Schools.AsNoTracking().AnyAsync(s => s.Id == request.schoolId);
    if (!schoolExists)
    {
        return Results.NotFound(new { message = "School not found." });
    }

    var visitor = await db.GetOrCreateVisitorAsync(
        request.schoolId,
        request.fullName,
        request.contactPhoneNumber,
        request.vehicleLicensePlate);

    var visit = new VisitEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = request.schoolId,
        VisitorId = visitor.Id,
        VisitType = VisitType.WalkIn,
        Purpose = request.purpose.Trim(),
        CheckedInAt = DateTimeOffset.UtcNow,
        Status = VisitStatus.In,
        BadgeCode = $"badge-{Guid.NewGuid():N}"
    };
    db.Visits.Add(visit);

    db.ActivityLogs.Add(new ActivityLogEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = request.schoolId,
        ActorUserId = Guid.Empty,
        Action = "VISITOR_CHECKED_IN_WALKIN",
        EntityType = "Visit",
        EntityId = visit.Id.ToString(),
        Details = $"Badge: {visit.BadgeCode}",
        Timestamp = DateTimeOffset.UtcNow
    });

    await db.SaveChangesAsync();
    
    // Create the response object with the actual values
    var responseObject = new WalkInCheckInResponse
    {
        Id = visit.Id.ToString(),
        FullName = visitor.FullName,
        VisitorId = visitor.Id.ToString(),
        BadgeCode = visit.BadgeCode,
        Purpose = visit.Purpose,
        CheckedInAt = visit.CheckedInAt.ToString("O"),
        Status = visit.Status.ToString()
    };
    
    // Serialize explicitly with camelCase naming policy
    var options = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
    var json = System.Text.Json.JsonSerializer.Serialize(responseObject, options);
    
    return Results.Text(json, contentType: "application/json", statusCode: 201);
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

// ================ USER ACCOUNT ENDPOINTS ================

api.MapPost("/auth/forgot-password", async (ForgotPasswordRequest request, UserManager<ApplicationUser> userManager, IMfaService emailService) =>
{
    var user = await userManager.FindByEmailAsync(request.Email.Trim());
    if (user is null || !user.Active)
    {
        // Don't reveal if email exists - security best practice
        return Results.Ok(new { message = "If the email exists, a password reset code has been sent" });
    }

    var resetCode = Guid.NewGuid().ToString().Substring(0, 8).ToUpper();
    user.PasswordResetToken = resetCode;
    user.PasswordResetTokenExpiryAt = DateTimeOffset.UtcNow.AddHours(1);
    user.UpdatedAt = DateTimeOffset.UtcNow;

    var result = await userManager.UpdateAsync(user);
    if (!result.Succeeded)
    {
        return Results.BadRequest(new { message = "Failed to generate reset code", errors = result.Errors });
    }

    try
    {
        await emailService.SendMfaCodeAsync(user.Email!, $"Your password reset code is: {resetCode}\n\nThis code expires in 1 hour.");
        return Results.Ok(new { message = "If the email exists, a password reset code has been sent" });
    }
    catch (Exception ex)
    {
        return Results.BadRequest(new { message = $"Failed to send reset code: {ex.Message}" });
    }
});

// ================ SYSTEM ADMIN v1 API ENDPOINTS ================

// GET /api/v1/institutions - List all schools/institutions
api.MapGet("/v1/institutions", async (VamsDbContext db) =>
{
    var institutions = await db.Schools
        .Select(s => new
        {
            id = s.Id,
            name = s.Name,
            status = s.Active ? "Active" : "Suspended",
            created_at = s.CreatedAt,
            created_by_email = s.CreatedByEmail
        })
        .ToListAsync();

    // Sort client-side since SQLite doesn't support DateTimeOffset in ORDER BY
    var sorted = institutions.OrderByDescending(x => x.created_at).ToList();

    return Results.Ok(new { institutions = sorted });
}).RequireAuthorization();

// POST /api/v1/institutions - Onboard new school
api.MapPost("/v1/institutions", async (OnboardInstitutionRequest request, VamsDbContext db, UserManager<ApplicationUser> userManager) =>
{
    if (string.IsNullOrWhiteSpace(request.Name))
        return Results.BadRequest(new { error = "Institution name is required" });

    if (string.IsNullOrWhiteSpace(request.SuperAdminEmail))
        return Results.BadRequest(new { error = "Super admin email is required" });

    // Check if school already exists
    var existingSchool = await db.Schools.FirstOrDefaultAsync(s => s.Name == request.Name);
    if (existingSchool is not null)
        return Results.BadRequest(new { error = "Institution with this name already exists" });

    var schoolId = Guid.NewGuid();
    var school = new SchoolEntity
    {
        Id = schoolId,
        Name = request.Name,
        Active = false,
        CreatedAt = DateTimeOffset.UtcNow,
        CreatedByEmail = "system@krogvams.com"
    };

    db.Schools.Add(school);

    // Create Super Admin user for this school
    var superAdminUser = new ApplicationUser
    {
        Id = Guid.NewGuid(),
        UserName = request.SuperAdminEmail,
        Email = request.SuperAdminEmail,
        FullName = request.SuperAdminName ?? "School Administrator",
        PhoneNumber = request.SuperAdminPhone,
        Role = UserRole.SchoolAdmin,
        SchoolId = schoolId,
        Active = false,
        TwoFactorEnabled = true,
        UpdatedAt = DateTimeOffset.UtcNow
    };

    var passwordResult = await userManager.CreateAsync(superAdminUser, "TempPassword@123");
    if (!passwordResult.Succeeded)
    {
        return Results.BadRequest(new { error = "Failed to create super admin user", errors = passwordResult.Errors });
    }

    await db.SaveChangesAsync();

    return Results.Created($"/api/v1/institutions/{schoolId}", new
    {
        institution = new
        {
            id = school.Id,
            name = school.Name,
            status = "Pending",
            super_admin_email = request.SuperAdminEmail,
            super_admin_name = request.SuperAdminName
        }
    });
}).RequireAuthorization();

// PUT /api/v1/institutions/{id}/activate - Activate institution
api.MapPut("/v1/institutions/{id}/activate", async (Guid id, VamsDbContext db, UserManager<ApplicationUser> userManager) =>
{
    var school = await db.Schools.FirstOrDefaultAsync(s => s.Id == id);
    if (school is null)
        return Results.NotFound(new { error = "Institution not found" });

    school.Active = true;

    // Activate the super admin user
    var superAdmin = await userManager.Users.FirstOrDefaultAsync(u => u.SchoolId == id && u.Role == UserRole.SchoolAdmin);
    if (superAdmin is not null)
    {
        superAdmin.Active = true;
        await userManager.UpdateAsync(superAdmin);
    }

    db.Schools.Update(school);
    await db.SaveChangesAsync();

    return Results.Ok(new { message = "Institution activated successfully" });
}).RequireAuthorization();

// PUT /api/v1/institutions/{id}/status - Change institution status
api.MapPut("/v1/institutions/{id}/status", async (Guid id, ChangeInstitutionStatusRequest request, VamsDbContext db) =>
{
    var school = await db.Schools.FirstOrDefaultAsync(s => s.Id == id);
    if (school is null)
        return Results.NotFound(new { error = "Institution not found" });

    school.Active = request.Status == "Active";
    db.Schools.Update(school);
    await db.SaveChangesAsync();

    return Results.Ok(new { message = $"Institution status changed to {request.Status}" });
}).RequireAuthorization();

// GET /api/v1/users - List all platform users
api.MapGet("/v1/users", async (VamsDbContext db, UserManager<ApplicationUser> userManager) =>
{
    var users = await userManager.Users
        .Where(u => u.Active)
        .Select(u => new
        {
            id = u.Id,
            email = u.Email,
            full_name = u.FullName,
            phone = u.PhoneNumber,
            role = u.Role.ToString(),
            school_id = u.SchoolId,
            two_factor_enabled = u.TwoFactorEnabled,
            created_at = u.UpdatedAt
        })
        .ToListAsync();

    // Sort client-side since SQLite doesn't support DateTimeOffset in ORDER BY
    var sorted = users.OrderByDescending(u => u.created_at).ToList();

    return Results.Ok(new { users = sorted });
}).RequireAuthorization();

// POST /api/v1/users/{id}/reset-password - Reset user password
api.MapPost("/v1/users/{id}/reset-password", async (Guid id, UserManager<ApplicationUser> userManager) =>
{
    var user = await userManager.FindByIdAsync(id.ToString());
    if (user is null)
        return Results.NotFound(new { error = "User not found" });

    var tempPassword = $"TempReset@{Guid.NewGuid().ToString().Substring(0, 8)}";
    var result = await userManager.RemovePasswordAsync(user);
    if (!result.Succeeded)
        return Results.BadRequest(new { error = "Failed to reset password" });

    result = await userManager.AddPasswordAsync(user, tempPassword);
    if (!result.Succeeded)
        return Results.BadRequest(new { error = "Failed to set temporary password" });

    return Results.Ok(new { message = $"Password reset. Temporary password: {tempPassword}", temporary_password = tempPassword });
}).RequireAuthorization();

// GET /api/v1/audit - List system audit logs
api.MapGet("/v1/audit", async (VamsDbContext db) =>
{
    var logs = await db.ActivityLogs
        .Take(500)
        .Select(al => new
        {
            id = al.Id,
            action = al.Action,
            entity_type = al.EntityType,
            entity_id = al.EntityId,
            details = al.Details,
            timestamp = al.Timestamp,
            school_id = al.SchoolId
        })
        .ToListAsync();

    // Sort client-side since SQLite doesn't support DateTimeOffset in ORDER BY
    var sorted = logs.OrderByDescending(al => al.timestamp).ToList();

    return Results.Ok(new { logs = sorted, total = sorted.Count });
}).RequireAuthorization();


api.MapPost("/auth/reset-password", async (ResetPasswordRequest request, UserManager<ApplicationUser> userManager) =>
{
    var user = await userManager.FindByEmailAsync(request.Email.Trim());
    if (user is null || !user.Active)
    {
        return Results.Json(new { message = "Invalid email or user account" }, statusCode: StatusCodes.Status401Unauthorized);
    }

    if (string.IsNullOrEmpty(user.PasswordResetToken) || user.PasswordResetToken != request.ResetCode.Trim())
    {
        return Results.BadRequest(new { message = "Invalid or expired reset code" });
    }

    if (DateTimeOffset.UtcNow > user.PasswordResetTokenExpiryAt)
    {
        return Results.BadRequest(new { message = "Reset code has expired" });
    }

    var result = await userManager.RemovePasswordAsync(user);
    if (!result.Succeeded)
    {
        return Results.BadRequest(new { message = "Failed to reset password", errors = result.Errors });
    }

    result = await userManager.AddPasswordAsync(user, request.NewPassword);
    if (!result.Succeeded)
    {
        return Results.BadRequest(new { message = "Failed to set new password", errors = result.Errors });
    }

    user.PasswordResetToken = null;
    user.PasswordResetTokenExpiryAt = null;
    user.UpdatedAt = DateTimeOffset.UtcNow;
    await userManager.UpdateAsync(user);

    return Results.Ok(new { message = "Password reset successful" });
});

api.MapPost("/auth/change-password", async (ChangePasswordRequest request, HttpContext context, UserManager<ApplicationUser> userManager) =>
{
    var userId = context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
    if (string.IsNullOrEmpty(userId) || !Guid.TryParse(userId, out var userIdGuid))
    {
        return Results.Unauthorized();
    }

    var user = await userManager.FindByIdAsync(userIdGuid.ToString());
    if (user is null || !user.Active)
    {
        return Results.Unauthorized();
    }

    var passwordValid = await userManager.CheckPasswordAsync(user, request.CurrentPassword);
    if (!passwordValid)
    {
        return Results.BadRequest(new { message = "Current password is incorrect" });
    }

    var result = await userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
    if (!result.Succeeded)
    {
        return Results.BadRequest(new { message = "Failed to change password", errors = result.Errors });
    }

    user.UpdatedAt = DateTimeOffset.UtcNow;
    await userManager.UpdateAsync(user);

    return Results.Ok(new { message = "Password changed successfully" });
}).RequireAuthorization();

api.MapPut("/auth/profile", async (UpdateProfileRequest request, HttpContext context, UserManager<ApplicationUser> userManager, VamsDbContext db) =>
{
    var userId = context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
    if (string.IsNullOrEmpty(userId) || !Guid.TryParse(userId, out var userIdGuid))
    {
        return Results.Unauthorized();
    }

    var user = await userManager.FindByIdAsync(userIdGuid.ToString());
    if (user is null || !user.Active)
    {
        return Results.Unauthorized();
    }

    if (!string.IsNullOrEmpty(request.FullName))
    {
        user.FullName = request.FullName.Trim();
    }

    if (!string.IsNullOrEmpty(request.PhoneNumber))
    {
        user.PhoneNumber = request.PhoneNumber.Trim();
    }

    user.UpdatedAt = DateTimeOffset.UtcNow;
    var result = await userManager.UpdateAsync(user);
    if (!result.Succeeded)
    {
        return Results.BadRequest(new { message = "Failed to update profile", errors = result.Errors });
    }

    db.ActivityLogs.Add(new ActivityLogEntity
    {
        Id = Guid.NewGuid(),
        SchoolId = user.SchoolId,
        ActorUserId = user.Id,
        Action = "PROFILE_UPDATED",
        EntityType = "User",
        EntityId = user.Id.ToString(),
        Details = $"User {user.Email} updated profile",
        Timestamp = DateTimeOffset.UtcNow
    });
    await db.SaveChangesAsync();

    return Results.Ok(new { id = user.Id, email = user.Email, name = user.FullName, phone = user.PhoneNumber, role = user.Role.ToString(), schoolId = user.SchoolId });
}).RequireAuthorization();

api.MapPost("/auth/resend-mfa", async (ResendMfaRequest request, UserManager<ApplicationUser> userManager, IMfaService mfaService, IMemoryCache cache) =>
{
    var user = await userManager.FindByEmailAsync(request.Email.Trim());
    if (user is null || !user.Active || !user.TwoFactorEnabled)
    {
        return Results.BadRequest(new { message = "User not found or MFA not enabled" });
    }

    var mfaCode = user.MfaCode ?? Guid.NewGuid().ToString().Substring(0, 6).ToUpper();
    var sessionId = Guid.NewGuid().ToString();

    try
    {
        await mfaService.SendMfaCodeAsync(user.Email!, mfaCode);
        cache.Set($"mfa:{sessionId}", new MfaSession { UserId = user.Id, Code = mfaCode, ExpiresAt = DateTimeOffset.UtcNow.AddMinutes(5) }, TimeSpan.FromMinutes(5));
        return Results.Ok(new { sessionId, message = "MFA code resent to email" });
    }
    catch (Exception ex)
    {
        return Results.BadRequest(new { message = $"Failed to send MFA code: {ex.Message}" });
    }
});

app.Run();
}
}
