#!/usr/bin/env bash
set -eu
cd -- "$(dirname -- "$0")"
export GIT_LITERAL_PATHSPECS=1

# עבודה במאגר ייעודי בלבד
[[ -d .git && -d data && ! -L data ]] || { echo 'יש לאתחל את הפרויקט לפי המדריך'; exit 1; }

ready() {
    [[ $(git branch --show-current) == main && -z $(git status --porcelain) ]] &&
    [[ -z $(find data \( -type l -o -name .git \) -print -quit) ]] &&
    [[ -z $(git ls-files -o -i --exclude-standard -- data) ]] &&
    git var GIT_AUTHOR_IDENT >/dev/null
}
# בדיקת נתיב יחסי, כולל שמות עם רווחים
ask_path() {
    read -rp "$1 " name
    if [[ -z $name || $name == /* || /$name/ == */../* || /$name/ == */./* ||
          /$name/ == *//* || /$name/ == */.git/* || $name == *'.gitkeep'* ||
          $name == *'.gitignore'* || $name == *'.gitattributes'* ]]; then
        echo 'נתיב לא תקין'
        return 1
    fi
    path="data/$name"
}
save() {
    git add -f -A -- data
    if ! git diff --cached --quiet; then git commit -m "$1"; fi
}
advance() {
    if git show-ref --verify --quiet "refs/heads/$1"; then
        git merge-base --is-ancestor "$1" main || { echo 'הענף התפצל. יש לבדוק את ההיסטוריה'; exit 1; }
        git switch "$1"
        git merge --ff-only main
    else
        git switch -c "$1"
    fi
}
while true; do
    echo '
1  הצגת קבצים ותיקיות
2  יצירת תיקייה
3  יצירת קובץ עם תוכן
4  קריאת קובץ
5  העתקה
6  העברה או שינוי שם
7  מחיקה
8  עדכון הגיבוי
9  שחזור מלא מהגיבוי
10 היסטוריית Git
0  יציאה'
    read -rp 'בחירה > ' op || break
    case $op in
        0) break ;;
        1) find data -mindepth 1 ! -name .gitkeep -printf '%P\n'; continue ;;
        10) git --no-pager log --graph --all --decorate --oneline; continue ;;
        [2-9]) ;;
        *) echo 'בחירה שגויה'; continue ;;
    esac
    ready || { echo 'בדוק ענף main, זהות Git, שינויים פתוחים, קישורים וקבצים מוחרגים'; continue; }
    if (( op < 8 )); then ask_path 'נתיב יחסי בתוך data >' || continue; fi
    case $op in
        2|3)
            [[ ! -e $path && -d $(dirname -- "$path") ]] || { echo 'השם תפוס או תיקיית האב חסרה'; continue; }
            if [[ $op == 2 ]]; then
                mkdir -- "$path"
                touch "$path/.gitkeep"
            else
                read -rp 'תוכן הקובץ > ' line
                printf '%s\n' "$line" > "$path"
            fi
            save "Create $name" ;;
        4) if [[ -f $path ]]; then cat -- "$path"; else echo 'הקובץ חסר'; fi ;;
        5|6)
            src=$path
            ask_path 'נתיב יעד חדש כולל השם >' || continue
            [[ -e $src && ! -e $path && -d $(dirname -- "$path") && $path != "$src/"* ]] ||
                { echo 'בדוק מקור ויעד'; continue; }
            if [[ $op == 5 ]]; then cp -R -- "$src" "$path"; else mv -- "$src" "$path"; fi
            save "$src -> $path" ;;
        7)
            [[ -e $path ]] || { echo 'הנתיב חסר'; continue; }
            read -rp "למחיקת $path וכל תוכנו הקלד DELETE > " answer
            [[ $answer == DELETE ]] || continue
            rm -r -- "$path"
            save "Delete $name" ;;
        8)
            advance backup
            git switch main
            git log -1 --oneline backup ;;
        9)
            git show-ref --verify --quiet refs/heads/backup || { echo 'אין גיבוי'; continue; }
            git --no-pager diff --stat main backup -- data
            read -rp 'להחלפת כל תוכן data בגרסת הגיבוי הקלד RESTORE > ' answer
            [[ $answer == RESTORE ]] || continue
            advance restore
            git restore --source=backup --staged --worktree -- data
            save 'Restore data from backup'
            git switch main
            git merge --no-ff restore -m 'Merge restored data'
            git diff --exit-code backup main -- data
            echo 'השחזור נבדק בהצלחה' ;;
    esac
done
