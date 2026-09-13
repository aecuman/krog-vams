using System.Collections.Concurrent;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddCors(options =>
{
    options.AddPolicy("frontend", policy =>
        policy
            .AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod());
});
builder.Services.AddSingleton<AppState>();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("frontend");
app.UseHttpsRedirection();

var api = app.MapGroup("/api");

api.MapPost("/auth/login", (LoginRequest request, AppState state) =>
{
    var user = state.Users.Values.FirstOrDefault(u =>
        string.Equals(u.Email, request.Email, StringComparison.OrdinalIgnoreCase));

    if (user is null)
    {
        return Results.Unauthorized();
    }

    if (request.RequireTwoFactorCode && request.TwoFactorCode != "123456")
    {
        return Results.BadRequest(new { message = "Invalid two-factor code." });
    }

    return Results.Ok(new LoginResponse(user.Id, user.Role.ToString(), $"demo-token-{user.Id}"));
});

api.MapGet("/schools", (AppState state) =>
    Results.Ok(state.Schools.Values.OrderBy(x => x.Name)));

api.MapPost("/system-admin/schools", (CreateSchoolRequest request, AppState state) =>
{
    var schoolId = Guid.NewGuid();
    var school = new School(schoolId, request.Name.Trim(), true, DateTimeOffset.UtcNow, request.SchoolAdminEmail.Trim());
    state.Schools[schoolId] = school;

    var schoolAdminId = Guid.NewGuid();
    var admin = new User(
        schoolAdminId,
        schoolId,
        UserRole.SchoolAdmin,
        request.SchoolAdminName.Trim(),
        request.SchoolAdminEmail.Trim(),
        request.SchoolAdminPhone.Trim(),
        true,
        true);
    state.Users[schoolAdminId] = admin;

    state.AddLog(schoolId, Guid.Empty, "SCHOOL_CREATED", "School", schoolId.ToString(),
        $"School {school.Name} created with admin {admin.Email}");

    return Results.Created($"/api/schools/{schoolId}", new { school, schoolAdmin = admin });
});

api.MapPost("/schools/{schoolId:guid}/users", (Guid schoolId, CreateUserRequest request, AppState state) =>
{
    if (!state.Schools.ContainsKey(schoolId))
    {
        return Results.NotFound(new { message = "School not found." });
    }

    if (request.Role is UserRole.SystemAdmin or UserRole.SchoolAdmin)
    {
        return Results.BadRequest(new { message = "Use this endpoint to create Guard or Teacher users only." });
    }

    var userId = Guid.NewGuid();
    var user = new User(
        userId,
        schoolId,
        request.Role,
        request.Name.Trim(),
        request.Email.Trim(),
        request.Phone.Trim(),
        true,
        request.TwoFactorEnabled);

    state.Users[userId] = user;
    state.AddLog(schoolId, userId, "USER_CREATED", "User", userId.ToString(), $"Created {request.Role} user");

    return Results.Created($"/api/users/{userId}", user);
});

api.MapGet("/schools/{schoolId:guid}/users", (Guid schoolId, AppState state) =>
{
    var users = state.Users.Values.Where(x => x.SchoolId == schoolId).OrderBy(x => x.Name).ToList();
    return Results.Ok(users);
});

api.MapGet("/schools/{schoolId:guid}/visitors", (Guid schoolId, AppState state) =>
{
    var visitors = state.Visitors.Values.Where(x => x.SchoolId == schoolId).OrderBy(x => x.FullName).ToList();
    return Results.Ok(visitors);
});

api.MapPost("/visitors/pre-register", (PreRegisterVisitorRequest request, AppState state) =>
{
    if (!state.Schools.ContainsKey(request.SchoolId))
    {
        return Results.NotFound(new { message = "School not found." });
    }

    var visitor = state.GetOrCreateVisitor(
        request.SchoolId,
        request.FullName,
        request.Phone,
        request.VehicleLicensePlate);

    var qrToken = $"qr-{Guid.NewGuid():N}";
    var preRegistration = new PreRegistration(
        Guid.NewGuid(),
        request.SchoolId,
        visitor.Id,
        request.PurposeOfVisit.Trim(),
        request.HostTeacherName.Trim(),
        qrToken,
        DateTimeOffset.UtcNow);

    state.PreRegistrations[preRegistration.Id] = preRegistration;
    state.AddLog(request.SchoolId, Guid.Empty, "VISITOR_PRE_REGISTERED", "Visitor", visitor.Id.ToString(), $"QR token issued: {qrToken}");

    return Results.Ok(preRegistration);
});

api.MapPost("/visitors/walkin-checkin", (WalkInCheckInRequest request, AppState state) =>
{
    if (!state.Schools.ContainsKey(request.SchoolId))
    {
        return Results.NotFound(new { message = "School not found." });
    }

    var visitor = state.GetOrCreateVisitor(
        request.SchoolId,
        request.FullName,
        request.ContactPhoneNumber,
        request.VehicleLicensePlate);

    var visit = new Visit(
        Guid.NewGuid(),
        request.SchoolId,
        visitor.Id,
        VisitType.WalkIn,
        request.PurposeOfVisit.Trim(),
        null,
        null,
        DateTimeOffset.UtcNow,
        null,
        VisitStatus.In,
        $"badge-{Guid.NewGuid():N}");

    state.Visits[visit.Id] = visit;
    state.AddLog(request.SchoolId, Guid.Empty, "VISITOR_CHECKED_IN_WALKIN", "Visit", visit.Id.ToString(), $"Badge: {visit.BadgeCode}");

    return Results.Ok(visit);
});

api.MapPost("/visits/qr-checkin", (QrCheckInRequest request, AppState state) =>
{
    var registration = state.PreRegistrations.Values.FirstOrDefault(x => x.QrToken == request.QrToken.Trim());
    if (registration is null)
    {
        return Results.NotFound(new { message = "QR token not recognized." });
    }

    var visit = new Visit(
        Guid.NewGuid(),
        registration.SchoolId,
        registration.VisitorId,
        VisitType.PreRegistered,
        registration.Purpose,
        registration.HostTeacherName,
        registration.QrToken,
        DateTimeOffset.UtcNow,
        null,
        VisitStatus.In,
        $"badge-{Guid.NewGuid():N}");

    state.Visits[visit.Id] = visit;
    state.AddLog(registration.SchoolId, Guid.Empty, "VISITOR_CHECKED_IN_QR", "Visit", visit.Id.ToString(), $"QR: {registration.QrToken}");

    return Results.Ok(visit);
});

api.MapPost("/visits/badge-checkout", (BadgeCheckoutRequest request, AppState state) =>
{
    var visit = state.Visits.Values.FirstOrDefault(x =>
        x.BadgeCode == request.BadgeCode.Trim() && x.Status == VisitStatus.In);

    if (visit is null)
    {
        return Results.NotFound(new { message = "Active visit for badge not found." });
    }

    var checkedOut = visit with
    {
        CheckedOutAt = DateTimeOffset.UtcNow,
        Status = VisitStatus.Out
    };

    state.Visits[visit.Id] = checkedOut;
    state.AddLog(visit.SchoolId, Guid.Empty, "VISITOR_CHECKED_OUT", "Visit", visit.Id.ToString(), $"Badge: {visit.BadgeCode}");

    return Results.Ok(checkedOut);
});

api.MapGet("/schools/{schoolId:guid}/visits", (Guid schoolId, AppState state) =>
{
    var visits = state.Visits.Values.Where(x => x.SchoolId == schoolId)
        .OrderByDescending(x => x.CheckedInAt).ToList();
    return Results.Ok(visits);
});

api.MapGet("/schools/{schoolId:guid}/activity-logs", (Guid schoolId, AppState state) =>
{
    var logs = state.ActivityLogs.Where(x => x.SchoolId == schoolId)
        .OrderByDescending(x => x.Timestamp).Take(200).ToList();
    return Results.Ok(logs);
});

app.Run();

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

record School(Guid Id, string Name, bool Active, DateTimeOffset CreatedAt, string CreatedByEmail);
record User(Guid Id, Guid SchoolId, UserRole Role, string Name, string Email, string Phone, bool Active, bool TwoFactorEnabled);
record Visitor(Guid Id, Guid SchoolId, string FullName, string Phone, string VehicleLicensePlate);
record Visit(
    Guid Id,
    Guid SchoolId,
    Guid VisitorId,
    VisitType VisitType,
    string Purpose,
    string? HostTeacherName,
    string? QrToken,
    DateTimeOffset CheckedInAt,
    DateTimeOffset? CheckedOutAt,
    VisitStatus Status,
    string BadgeCode);
record ActivityLog(Guid Id, Guid SchoolId, Guid ActorUserId, string Action, string EntityType, string EntityId, string Details, DateTimeOffset Timestamp);
record PreRegistration(Guid Id, Guid SchoolId, Guid VisitorId, string Purpose, string HostTeacherName, string QrToken, DateTimeOffset CreatedAt);

record LoginRequest(string Email, bool RequireTwoFactorCode, string? TwoFactorCode);
record LoginResponse(Guid UserId, string Role, string AccessToken);
record CreateSchoolRequest(string Name, string SchoolAdminName, string SchoolAdminEmail, string SchoolAdminPhone);
record CreateUserRequest(UserRole Role, string Name, string Email, string Phone, bool TwoFactorEnabled);
record PreRegisterVisitorRequest(Guid SchoolId, string FullName, string Phone, string VehicleLicensePlate, string PurposeOfVisit, string HostTeacherName);
record WalkInCheckInRequest(Guid SchoolId, string FullName, string ContactPhoneNumber, string VehicleLicensePlate, string PurposeOfVisit);
record QrCheckInRequest(string QrToken);
record BadgeCheckoutRequest(string BadgeCode);

sealed class AppState
{
    public ConcurrentDictionary<Guid, School> Schools { get; } = new();
    public ConcurrentDictionary<Guid, User> Users { get; } = new();
    public ConcurrentDictionary<Guid, Visitor> Visitors { get; } = new();
    public ConcurrentDictionary<Guid, Visit> Visits { get; } = new();
    public ConcurrentDictionary<Guid, PreRegistration> PreRegistrations { get; } = new();
    public ConcurrentBag<ActivityLog> ActivityLogs { get; } = new();

    public AppState()
    {
        var systemSchoolId = Guid.NewGuid();
        Schools[systemSchoolId] = new School(systemSchoolId, "Demo School", true, DateTimeOffset.UtcNow, "system@krog-vams.local");

        var systemAdmin = new User(Guid.NewGuid(), systemSchoolId, UserRole.SystemAdmin, "System Admin", "sysadmin@krog-vams.local", "0000000000", true, true);
        Users[systemAdmin.Id] = systemAdmin;

        var schoolAdmin = new User(Guid.NewGuid(), systemSchoolId, UserRole.SchoolAdmin, "Demo School Admin", "admin@demo.school", "0700000001", true, true);
        var guard = new User(Guid.NewGuid(), systemSchoolId, UserRole.Guard, "Main Gate Guard", "guard@demo.school", "0700000002", true, false);
        var teacher = new User(Guid.NewGuid(), systemSchoolId, UserRole.Teacher, "Class Teacher", "teacher@demo.school", "0700000003", true, false);

        Users[schoolAdmin.Id] = schoolAdmin;
        Users[guard.Id] = guard;
        Users[teacher.Id] = teacher;
    }

    public Visitor GetOrCreateVisitor(Guid schoolId, string fullName, string phone, string vehiclePlate)
    {
        var normalizedName = fullName.Trim();
        var normalizedPhone = phone.Trim();

        var existing = Visitors.Values.FirstOrDefault(v =>
            v.SchoolId == schoolId &&
            string.Equals(v.FullName, normalizedName, StringComparison.OrdinalIgnoreCase) &&
            string.Equals(v.Phone, normalizedPhone, StringComparison.OrdinalIgnoreCase));

        if (existing is not null)
        {
            var updated = existing with { VehicleLicensePlate = vehiclePlate.Trim() };
            Visitors[existing.Id] = updated;
            return updated;
        }

        var visitor = new Visitor(Guid.NewGuid(), schoolId, normalizedName, normalizedPhone, vehiclePlate.Trim());
        Visitors[visitor.Id] = visitor;
        return visitor;
    }

    public void AddLog(Guid schoolId, Guid actorUserId, string action, string entityType, string entityId, string details)
    {
        ActivityLogs.Add(new ActivityLog(Guid.NewGuid(), schoolId, actorUserId, action, entityType, entityId, details, DateTimeOffset.UtcNow));
    }
}
