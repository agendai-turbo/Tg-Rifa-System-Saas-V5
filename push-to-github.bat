git add .
git commit -m "fix: ajuste de rotas admin/superadmin, escopo PWA e slug exclusivo de cartela (V3)"
git branch -M main
git remote add saas_v3 https://github.com/agendai-turbo/Tg-Rifa-System-Saas-V3.git 2>nul || git remote set-url saas_v3 https://github.com/agendai-turbo/Tg-Rifa-System-Saas-V3.git
git push -u saas_v3 main

