# Blog comments

Published blog posts use [Utterances](https://utteranc.es/) for comments. The
widget connects to the public `bogas04/bogas04.github.io` repository and maps a
post to a GitHub issue by its pathname. Utterances creates an issue when the
first comment is submitted if no matching issue exists. The repository must
have Issues enabled and the Utterances GitHub App installed for posting to
work.

Comments are stored as GitHub issue comments. Existing Disqus comments are not
automatically imported or linked to the new issues; Disqus remains a separate
archive unless its data is migrated manually.

The blog listing and post pages preconnect to the Utterances widget and
authentication hosts to reduce connection setup time. The listing also hints the
browser to prefetch the widget script without executing it.

The widget script runs when a post mounts, and its iframe is switched from
Utterances' lazy default to eager loading. A link near the top of the post
invites readers to the widget, which loads current comments in the browser.

Utterances waits for its session-token endpoint before looking up comments when
a reader is signed in. If the widget has not sent its resize message after eight
seconds and a saved session exists, show a **Retry signed out** control. It
clears only that browser's Utterances session and reloads the widget on explicit
click; it does not revoke GitHub authorization or create a different issue.
