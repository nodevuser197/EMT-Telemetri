#!/bin/bash
# filepath: c:\Users\Administrator\Documents\GitHub\Tetra-Telemetri-Test-Utility\start-services.sh

echo "Tetra Telemetri Test Utility - PM2 Servis Başlatıcı"
echo "=================================================="

# Log dizinlerini oluştur
mkdir -p logs
mkdir -p Websocket/logs
mkdir -p TCP/logs

# PM2 ecosystem dosyasını kullanarak servisleri başlat
echo "Servisler başlatılıyor..."

# WebSocket Server'ı başlat
pm2 start Websocket/wsServer.js --name websocket-server

# TCP Server'ı başlat
pm2 start TCP/tcpServer.js --name tcp-server

echo "Servis durumu:"
pm2 status

echo ""
echo "Başlatılan servisler:"
echo "- WebSocket Server: http://localhost:3000"
echo "- TCP Server: Çalışıyor"
echo ""
echo "Servis loglarını görmek için:"
echo "  pm2 logs websocket-server"
echo "  pm2 logs tcp-server"
echo ""
echo "Servisleri durdurmak için:"
echo "  pm2 stop all"
echo "  pm2 delete all"