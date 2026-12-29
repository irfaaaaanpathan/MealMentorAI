param(
  [Parameter(Position=0)]
  [ValidateSet("start", "stop", "status")]
  [string]$Action = "status"
)

$rg = "mealmentor-rg"
$app = "mealmentor-api-21"
$plan = "mealmentor-plan"
$pg = "mealmentor-pg-21"

if ($Action -eq "start") {
  Write-Host "Starting MealMentor AI Azure stack..." -ForegroundColor Cyan
  az appservice plan update --name $plan --resource-group $rg --sku B1 -o none
  az postgres flexible-server start --name $pg --resource-group $rg
  az webapp start --name $app --resource-group $rg
  Write-Host "Ready! Note: Azure Automation will automatically pause everything at 12:00 AM IST tonight." -ForegroundColor Green
}
elseif ($Action -eq "stop") {
  Write-Host "Pausing MealMentor AI Azure stack to save credits..." -ForegroundColor Yellow
  az webapp stop --name $app --resource-group $rg
  az appservice plan update --name $plan --resource-group $rg --sku F1 -o none
  az postgres flexible-server stop --name $pg --resource-group $rg
  Write-Host "All Azure compute stopped / scaled to Free F1." -ForegroundColor Green
}

Write-Host "`nCurrent Azure Resource States:" -ForegroundColor White
$planSku = az appservice plan show --name $plan --resource-group $rg --query "sku.name" -o tsv
$appState = az webapp show --name $app --resource-group $rg --query "state" -o tsv
$pgState = az postgres flexible-server show --name $pg --resource-group $rg --query "state" -o tsv
Write-Host "  App Service Plan ($plan): $planSku"
Write-Host "  Web App ($app):           $appState"
Write-Host "  PostgreSQL ($pg):         $pgState"
