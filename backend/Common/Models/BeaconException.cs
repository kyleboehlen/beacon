namespace Common.Models;

// Thrown by a service to reject a request, with one error per reason. Controllers catch only this type and return
// its errors to the client, so any other exception stays a crash and its message never reaches a player.
public class BeaconException(BeaconError[] errors)
    : Exception(string.Join("; ", errors.Select(error => error.Message)))
{
    public BeaconError[] Errors { get; } = errors;
}
