#!/usr/bin/env bash
# Generates the .NET MAUI project from the official template, then applies TrafficMind's source on top.
# Targets iOS + Mac Catalyst (add Android later by editing TargetFrameworks).
set -euo pipefail
cd "$(dirname "$0")/.."

dotnet workload install maui || { echo "Run: sudo dotnet workload install maui"; exit 1; }

dotnet new maui -n TrafficMind.Mobile -o mobile/TrafficMind.Mobile --force
cd mobile/TrafficMind.Mobile
rm -f MainPage.xaml MainPage.xaml.cs
perl -pi -e 's#<TargetFrameworks>.*?</TargetFrameworks>#<TargetFrameworks>net9.0-ios;net9.0-maccatalyst</TargetFrameworks>#' TrafficMind.Mobile.csproj
perl -ni -e 'print unless /net9\.0-windows/' TrafficMind.Mobile.csproj
dotnet add package CommunityToolkit.Mvvm
dotnet add package Microsoft.Maui.Controls.Maps
cp -R ../overlay/* .
cd ../..
[ -f TrafficMind.sln ] && dotnet sln TrafficMind.sln add mobile/TrafficMind.Mobile/TrafficMind.Mobile.csproj || true
echo "Run on simulator:  dotnet build mobile/TrafficMind.Mobile -t:Run -f net9.0-ios"
