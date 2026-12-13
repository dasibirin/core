namespace _2026_10_06.Models;

public class UserAccount
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Role { get; set; } = "Customer";
    public bool IsActive { get; set; } = true;
    public List<string> Permissions { get; set; } = [];
    public string? AccessCode { get; set; }
}
