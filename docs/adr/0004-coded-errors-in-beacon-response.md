# Errors are coded entries in `BeaconResponse`

Every answer our endpoints give, including a rejection or a failed model validation, is a `BeaconResponse<T>`. A rejected request lists its reasons in `errors`, and each one has a required `code` from the shared `ErrorCode` enum and a readable `message`. Codes are sent as names (`"RulesConfigNotFound"`), so they are readable in responses and logs, and reordering the enum can't change their meaning.

The HTTP status says whether the backend finished processing the request, not whether the answer was yes. 200 means it did, and `success` holds the answer: a missing rules template or a broken rule is a 200 with `success: false`. Any other status means it did not: 400 for a malformed request, which is turned away before anything happens, and 500 for a crash, which can happen after data was saved.

An id in the wrong format, such as `abc`, counts as not found rather than malformed: it can't match anything, so the player gets the same 200 answer and code as for any other unknown id.

Because a rejection is a 200, a cache between the backend and the player can't tell it from a normal page. If it stored our responses, a player could keep being told that a rules template doesn't exist after it does, or see an old copy of saved data. So `/api` responses are sent with `Cache-Control: no-store`, which tells caches not to keep them. This is a precaution, not a fix for a problem we have seen.

## Considered Options

- **`ProblemDetails`, the standard .NET error format**: rejected. Every endpoint and the generated frontend types already use `BeaconResponse<T>`, and it can carry several errors at once, such as one per broken rule. A second error shape would mainly help API consumers outside Beacon, and there are none.
- **HTTP statuses for rejections (such as 404 for a missing template)**: rejected. One status can't describe several errors, and the frontend would have to read both the status and the code.
- **Codes as numbers, like the other enums**: rejected. A number says nothing in a log, and inserting a code in the middle of the enum would change the ones after it.

## Consequences

- A crash, or a request ASP.NET turns away before our code runs (such as a 415 for the wrong content type), has no `BeaconResponse` body, so a client can't expect codes on every failure.
- A 500 doesn't tell the client whether anything was saved, so repeating the request isn't always safe.
- A crash loses the `no-store` header, because ASP.NET clears the response before it sends the 500. We accept that: by the HTTP standard, a cache doesn't store a 500 unless a header tells it to.
- A code is added in the same change as the endpoint that returns it, so the enum lists only errors that can happen.
