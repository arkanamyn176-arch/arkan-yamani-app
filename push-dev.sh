#!/data/data/com.termux/files/usr/bin/bash
set -e
cd ~/arkan-app

msg="${1:-dev update $(date '+%Y-%m-%d %H:%M')}"
git add -A
if git diff --cached --quiet; then
  echo "لا توجد تغييرات جديدة للرفع."
  exit 0
fi

git commit -m "$msg"
git push -u origin main
echo "تم الرفع بنجاح — راجع تبويب Actions لبناء APK."
