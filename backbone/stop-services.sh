#!/bin/bash
# filepath: c:\Users\Administrator\Documents\GitHub\Tetra-Telemetri-Test-Utility\stop-services.sh

echo "Tetra Telemetri Test Utility - PM2 Servis Durdurucu"
echo "================================================="

echo "Tüm servisler durduruluyor..."
pm2 stop all
pm2 delete all

echo "Servislerin durumu:"
pm2 status

echo ""
echo "Tüm servisler başarıyla durduruldu ve temizlendi."