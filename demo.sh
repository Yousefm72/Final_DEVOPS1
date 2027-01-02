#!/usr/bin/env bash
set -eux
cd "$(dirname "$0")"
tmp=$(mktemp -d)
cp manager.sh "$tmp"
cd "$tmp"
git init -b main
git config user.name Demo
git config user.email demo@example.org
mkdir data
touch data/.gitkeep
git add .
git commit -m Init
printf '%s\n' 2 school 3 school/test.txt Ubuntu 8 7 school/test.txt DELETE 0 | bash manager.sh
test ! -e data/school/test.txt
printf '%s\n' 9 RESTORE 4 school/test.txt 0 | bash manager.sh
grep -Fx Ubuntu data/school/test.txt
git diff --exit-code backup main -- data
git switch -c feature-help
echo 'Run bash manager.sh' > help.txt
git add help.txt
git commit -m 'Add help'
git switch main
echo 'Ubuntu project' > notes.txt
git add notes.txt
git commit -m 'Add notes'
git log --oneline --graph --all --decorate
git switch feature-help
git rebase main
git switch main
git merge --ff-only feature-help
git log --oneline --graph --all --decorate
git status
echo "PASS $tmp"
