using Microsoft.AspNetCore.Mvc;
using _2026_10_06.Models;

namespace _2026_10_06.Controllers;

[ApiController]
[Route("[controller]")]
public class UserController : ControllerBase
{
    private static readonly List<UserAccount> Users =
    [
        new()
        {
            Id = 1,
            Name = "חיים",
            Email = "haim@drinklab.co",
            Role = "Admin",
            AccessCode = "1234",
            IsActive = true,
            Permissions = ["Drinks.View", "Drinks.Edit", "Users.Manage"]
        },
        new()
        {
            Id = 2,
            Name = "נועה כהן",
            Email = "noa@drinklab.co",
            Role = "Admin",
            IsActive = true,
            Permissions = ["Drinks.View", "Drinks.Edit", "Users.Manage"]
        },
        new()
        {
            Id = 3,
            Name = "אורי לוי",
            Email = "ori@drinklab.co",
            Role = "Editor",
            IsActive = true,
            Permissions = ["Drinks.View", "Drinks.Edit"]
        },
        new()
        {
            Id = 4,
            Name = "מיה ברק",
            Email = "maya@drinklab.co",
            Role = "Viewer",
            IsActive = false,
            Permissions = ["Drinks.View"]
        }
    ];

    [HttpGet]
    public ActionResult<IEnumerable<UserAccount>> Get() => Ok(Users.Select(PublicUser));

    [HttpPost("login")]
    public ActionResult<UserAccount> Login([FromBody] LoginRequest request)
    {
        var user = Users.FirstOrDefault(item =>
            item.AccessCode == request.AccessCode && item.IsActive);

        return user is null
            ? Unauthorized()
            : Ok(PublicUser(user));
    }

    [HttpPost]
    public ActionResult<UserAccount> Post([FromBody] UserAccount user)
    {
        if (!IsManager(Request)) return Forbid();
        if (string.IsNullOrWhiteSpace(user.Name) || string.IsNullOrWhiteSpace(user.Email))
            return BadRequest();
        if (string.IsNullOrWhiteSpace(user.AccessCode) ||
            user.AccessCode.Length != 4 ||
            !user.AccessCode.All(char.IsDigit))
            return BadRequest();
        if (Users.Any(item => item.AccessCode == user.AccessCode))
            return Conflict();

        user.Id = Users.Count == 0 ? 1 : Users.Max(item => item.Id) + 1;
        user.Role = "Customer";
        ApplyRolePermissions(user);
        Users.Add(user);
        return CreatedAtAction(nameof(Get), new { id = user.Id }, PublicUser(user));
    }

    [HttpPut("{id:int}")]
    public ActionResult<UserAccount> Put(int id, [FromBody] UserAccount user)
    {
        if (!IsManager(Request)) return Forbid();
        var existing = Users.FirstOrDefault(item => item.Id == id);
        if (existing is null)
            return NotFound();

        existing.Name = user.Name;
        existing.Email = user.Email;
        if (!string.IsNullOrWhiteSpace(user.AccessCode))
        {
            if (user.AccessCode.Length != 4 || !user.AccessCode.All(char.IsDigit))
                return BadRequest();
            if (Users.Any(item => item.Id != id && item.AccessCode == user.AccessCode))
                return Conflict();
            existing.AccessCode = user.AccessCode;
        }
        if (existing.Role == "Admin") existing.Role = "Admin";
        else existing.Role = "Customer";
        existing.IsActive = user.IsActive;
        ApplyRolePermissions(existing);
        return Ok(PublicUser(existing));
    }

    [HttpDelete("{id:int}")]
    public ActionResult Delete(int id)
    {
        if (!IsManager(Request)) return Forbid();
        var existing = Users.FirstOrDefault(item => item.Id == id);
        if (existing is null)
            return NotFound();

        Users.Remove(existing);
        return NoContent();
    }

    private static bool IsManager(HttpRequest request) =>
        request.Headers.TryGetValue("X-Manager-Code", out var code) &&
        code.ToString() == "1234";

    private static UserAccount PublicUser(UserAccount user) => new()
    {
        Id = user.Id,
        Name = user.Name,
        Email = user.Email,
        Role = user.Role,
        IsActive = user.IsActive,
        Permissions = [.. user.Permissions]
    };

    private static void ApplyRolePermissions(UserAccount user)
    {
        user.Permissions = user.Role switch
        {
            "Admin" => ["Drinks.View", "Drinks.Edit", "Users.Manage"],
            "Editor" => ["Drinks.View", "Drinks.Edit"],
            "Customer" => ["Drinks.View"],
            _ => ["Drinks.View"]
        };
    }
}

public class LoginRequest
{
    public string AccessCode { get; set; } = "";
}
