#!/bin/bash

# embeddedUpdater.sh
# Frontend build ve deploy script'i

# Renkli çıktı için tanımlar
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Log fonksiyonu
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Script başlangıcı
log "TEMT-Frontend Deploy Script Başlatılıyor..."

# Proje dizininde olduğumuzu kontrol et
if [ ! -f "package.json" ]; then
    error "package.json bulunamadı! Script'i proje dizininde çalıştırın."
    exit 1
fi

# Node.js ve npm kontrolü
if ! command -v npm &> /dev/null; then
    error "npm bulunamadı! Node.js yüklü olduğundan emin olun."
    exit 1
fi

# Hedef dizin tanımı
TARGET_DIR="/var/www/html/TEMT-Frontend"

# Hedef dizin var mı kontrol et
if [ ! -d "$TARGET_DIR" ]; then
    warning "Hedef dizin bulunamadı: $TARGET_DIR"
    log "Hedef dizin oluşturuluyor..."
      mkdir -p "$TARGET_DIR"
    if [ $? -ne 0 ]; then
        error "Hedef dizin oluşturulamadı!"
        exit 1
    fi
fi

# Backup oluştur (isteğe bağlı)
BACKUP_DIR="/tmp/temt-frontend-backup-$(date +'%Y%m%d_%H%M%S')"
if [ -d "$TARGET_DIR" ] && [ "$(ls -A $TARGET_DIR 2>/dev/null)" ]; then
    log "Mevcut dosyaların yedeği alınıyor: $BACKUP_DIR"
      cp -r "$TARGET_DIR" "$BACKUP_DIR"
fi

# Dependency'leri kontrol et ve gerekirse yükle
log "Dependencies kontrol ediliyor..."
if [ ! -d "node_modules" ]; then
    log "node_modules bulunamadı, npm install çalıştırılıyor..."
    npm install
    if [ $? -ne 0 ]; then
        error "npm install başarısız!"
        exit 1
    fi
fi

# Build işlemi
log "Build işlemi başlatılıyor..."
npm run build

# Build başarılı mı kontrol et
if [ $? -ne 0 ]; then
    error "Build işlemi başarısız!"
    exit 1
fi

# Dist klasörü var mı kontrol et
if [ ! -d "dist" ]; then
    error "dist klasörü bulunamadı! Build işlemi tamamlanmamış olabilir."
    exit 1
fi

# Hedef dizini temizle
log "Hedef dizin temizleniyor: $TARGET_DIR"
  rm -rf "$TARGET_DIR"/*

# Dist içeriğini hedef dizine kopyala
log "Build dosyaları kopyalanıyor..."
  cp -r dist/* "$TARGET_DIR"/

# Kopyalama başarılı mı kontrol et
if [ $? -ne 0 ]; then
    error "Dosya kopyalama işlemi başarısız!"
    
    # Backup varsa geri yükle
    if [ -d "$BACKUP_DIR" ]; then
        warning "Backup geri yükleniyor..."
          cp -r "$BACKUP_DIR"/* "$TARGET_DIR"/
    fi
    exit 1
fi

# Dosya izinlerini ayarla
log "Dosya izinleri ayarlanıyor..."
  chown -R www-data:www-data "$TARGET_DIR"
  chmod -R 755 "$TARGET_DIR"

# Deploy sonrası temizlik
log "Geçici dosyalar temizleniyor..."
if [ -d "$BACKUP_DIR" ]; then
    rm -rf "$BACKUP_DIR"
    log "Backup dosyaları temizlendi"
fi

# Özet bilgi
FILE_COUNT=$(find "$TARGET_DIR" -type f | wc -l)
TOTAL_SIZE=$(du -sh "$TARGET_DIR" | cut -f1)

success "Deploy işlemi tamamlandı!"
log "Toplam dosya sayısı: $FILE_COUNT"
log "Toplam boyut: $TOTAL_SIZE"
log "Hedef dizin: $TARGET_DIR"

# Web server'ı yeniden başlat (isteğe bağlı)
read -p "Web server'ı yeniden başlatmak istiyor musunuz? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    log "Web server yeniden başlatılıyor..."
     systemctl reload nginx 2>/dev/null ||  systemctl reload apache2 2>/dev/null || warning "Web server yeniden başlatılamadı"
fi

success "İşlem tamamlandı!"
