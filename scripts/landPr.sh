#!/bin/bash
# Land a pull request the way sessions here have since 2026-11-23: wait for CI on
# the PR's head, squash-merge at that exact sha if every check passed and the head
# has not moved, then wait for the deploy and the live-site check of the merge.
#
# Why a script: CI takes minutes and the deploy and live-site run minutes more, so
# a session starts this in the background and is told when it ends. It was a
# file in each session's scratchpad until 2026-12-11, which a new container
# never had.
#
# Usage: scripts/landPr.sh <pr number> <head sha> <commit title> <squash message file>
#   The title gets " (#<number>)" appended. The message file is the squash
#   commit's body, attribution trailers included.
# Needs `gh` with REST access (GraphQL is refused in a cloud session, so no
# `gh pr`). Do not push to the branch while this waits: it refuses a moved head.
# A job's log, afterwards: gh api repos/<repo>/actions/runs/<id>/jobs, then
#   curl -sL https://api.github.com/repos/<repo>/actions/jobs/<job id>/logs
# Who may merge, and after what, is .agents/project-profile.md's to say.
set -u
R=amelia-m/lspc-weather
N="$1"; SHA="$2"; TITLE="$3"; MSG="$4"
BRANCH=$(gh api "repos/$R/pulls/$N" --jq .head.ref)

runs() { gh api "repos/$R/commits/$SHA/check-runs" --jq '[.check_runs[] | {n: .name, s: .status, c: .conclusion}]' 2>/dev/null; }

# CI starts on the pull request's own event; when none has appeared after three
# minutes, dispatch it once on the branch.
dispatched=0
for i in $(seq 1 80); do
  j=$(runs); n=$(echo "$j" | jq 'length' 2>/dev/null || echo 0)
  if [ "${n:-0}" = "0" ] && [ "$i" -ge 9 ] && [ $dispatched = 0 ]; then
    gh api -X POST "repos/$R/actions/workflows/ci.yml/dispatches" -f ref="$BRANCH" >/dev/null 2>&1; dispatched=1
  fi
  if [ "${n:-0}" != "0" ] && [ "$(echo "$j" | jq '[.[] | select(.s != "completed")] | length')" = "0" ]; then break; fi
  sleep 20
done
echo "checks: $(runs)"
bad=$(runs | jq '[.[] | select(.c != "success" and .c != "skipped" and .c != "neutral")] | length')
n=$(runs | jq 'length')
if [ "${n:-0}" = "0" ] || [ "$bad" != "0" ]; then echo "NOT MERGED: CI not green"; exit 1; fi
head=$(gh api "repos/$R/pulls/$N" --jq .head.sha)
if [ "$head" != "$SHA" ]; then echo "NOT MERGED: head moved to $head"; exit 1; fi

m=$(gh api -X PUT "repos/$R/pulls/$N/merge" -f merge_method=squash -f sha="$SHA" -f commit_title="$TITLE (#$N)" -F commit_message=@"$MSG" --jq '.sha' 2>&1)
echo "merged: $m"
case "$m" in [0-9a-f]*) ;; *) exit 1;; esac

# The merge deploys, and the deploy starts the live-site check: wait for both.
for i in $(seq 1 60); do
  w=$(gh api "repos/$R/actions/runs?per_page=40" --jq "[.workflow_runs[] | select(.head_sha == \"$m\") | {n: .name, s: .status, c: .conclusion}]" 2>/dev/null)
  d=$(echo "$w" | jq -r '[.[] | select(.n == "Deploy to GitHub Pages")][0].c // "none"')
  l=$(echo "$w" | jq -r '[.[] | select(.n == "Live site check")][0].c // "none"')
  if [ "$d" != "none" ] && [ "$d" != "null" ] && [ "$l" != "none" ] && [ "$l" != "null" ]; then break; fi
  sleep 20
done
echo "after merge: $w"
