#include <stdint.h>
#include <string.h>
#include <stdlib.h>
#include <stdbool.h>
#include <stdio.h>

#define SEPARATOR_BYTE 0xFD
#define PACKET_SIZE 10

typedef struct __attribute__((packed))
{
  uint8_t speed;
  uint8_t batteryVoltage;
  uint16_t awaitkWh;
  uint16_t spentedkWh;
  uint8_t batteryTemperature;
  uint8_t motorTemperature;
  uint8_t bmsTemperature;
  uint8_t segment;
} exDataPack;

// Global değişkenler
exDataPack savedDataPack[256];
uint8_t savedIndex = 0;

/**
 * Gerekli buffer boyutunu hesaplar
 * @param packet_count: Kaç paket gönderilecek (0 = tüm saved paketler)
 * @return: Gerekli buffer boyutu
 */
size_t calculate_buffer_size(uint8_t packet_count)
{
    uint8_t packets_to_send = (packet_count == 0) ? savedIndex : 
                             (packet_count > savedIndex ? savedIndex : packet_count);
    
    if (packets_to_send == 0) return 0;
    
    // paket_sayısı * sizeof(exDataPack) + (paket_sayısı - 1) separator
    return (packets_to_send * sizeof(exDataPack)) + (packets_to_send - 1);
}

/**
 * Çoklu paket oluşturur
 * @param output_buffer: Çıkış buffer'ı (önceden allocate edilmiş olmalı)
 * @param max_buffer_size: Output buffer'ın maksimum boyutu
 * @param packet_count: Kaç tane paket gönderileceği (0 = tüm saved paketler)
 * @param clear_after_send: Gönderildikten sonra savedDataPack'i temizle mi?
 * @return: Oluşturulan buffer'ın boyutu, hata durumunda -1
 */
int create_multi_packet(uint8_t* output_buffer, size_t max_buffer_size, 
                       uint8_t packet_count, bool clear_after_send)
{
    if (!output_buffer || savedIndex == 0) {
        return -1; // Hata: geçersiz buffer veya kayıtlı paket yok
    }
    
    // Kaç paket göndereceğimizi belirle
    uint8_t packets_to_send = (packet_count == 0) ? savedIndex : 
                             (packet_count > savedIndex ? savedIndex : packet_count);
    
    // Gerekli buffer boyutunu hesapla
    size_t required_size = calculate_buffer_size(packet_count);
    
    if (required_size > max_buffer_size) {
        return -1; // Hata: buffer çok küçük
    }
    
    size_t buffer_pos = 0;
    
    // Her paketi buffer'a kopyala
    for (uint8_t i = 0; i < packets_to_send; i++) {
        // Paketi kopyala
        memcpy(&output_buffer[buffer_pos], &savedDataPack[i], sizeof(exDataPack));
        buffer_pos += sizeof(exDataPack);
        
        // Son paket değilse separator ekle
        if (i < packets_to_send - 1) {
            output_buffer[buffer_pos] = SEPARATOR_BYTE;
            buffer_pos++;
        }
    }
    
    // Gönderildikten sonra temizle (opsiyonel)
    if (clear_after_send) {
        if (packet_count == 0 || packet_count >= savedIndex) {
            // Tüm paketleri temizle
            savedIndex = 0;
            memset(savedDataPack, 0, sizeof(savedDataPack));
        } else {
            // Sadece gönderilen paketleri kaldır (array'i kaydır)
            memmove(savedDataPack, &savedDataPack[packets_to_send], 
                   (savedIndex - packets_to_send) * sizeof(exDataPack));
            savedIndex -= packets_to_send;
            
            // Temizlenen kısmı sıfırla
            memset(&savedDataPack[savedIndex], 0, 
                   packets_to_send * sizeof(exDataPack));
        }
    }
    
    return (int)buffer_pos; // Oluşturulan buffer boyutu
}

/**
 * Yeni paket ekler
 * @param packet: Eklenecek paket
 * @return: true başarılı, false buffer dolu
 */
bool add_packet(const exDataPack* packet)
{
    if (savedIndex >= 256 || !packet) {
        return false; // Buffer dolu veya geçersiz paket
    }
    
    savedDataPack[savedIndex] = *packet;
    savedIndex++;
    return true;
}

/**
 * Kullanım örneği
 */
void example_usage()
{
    // Örnek paketler ekle
    exDataPack sample_packet = {
        .speed = 50,
        .batteryVoltage = 48,
        .awaitkWh = 850,
        .spentedkWh = 150,
        .batteryTemperature = 25,
        .motorTemperature = 30,
        .bmsTemperature = 28,
        .segment = 1
    };
    
    // 3 paket ekle
    add_packet(&sample_packet);
    sample_packet.segment = 2;
    add_packet(&sample_packet);
    sample_packet.segment = 3;
    add_packet(&sample_packet);
    
    // Tam gerekli boyutu hesapla
    size_t needed_size = calculate_buffer_size(0); // Tüm paketler için
    uint8_t* send_buffer = malloc(needed_size);
    
    if (send_buffer) {
        // Tüm paketleri gönder ve temizle
        int buffer_size = create_multi_packet(send_buffer, needed_size, 0, true);
        
        if (buffer_size > 0) {
            // TCP/UDP ile gönder
            // send_tcp_data(send_buffer, buffer_size);
            printf("Buffer oluşturuldu: %d bytes (hesaplanan: %zu)\n", buffer_size, needed_size);
        }
        
        free(send_buffer);
    }
}
    }
    
    size_t pos = 0;
    for (uint8_t i = 0; i < packets_to_send; i++) {
        memcpy(&stack_buffer[pos], &savedDataPack[i], PACKET_SIZE);
        pos += PACKET_SIZE;
        
        if (i < packets_to_send - 1) {
            stack_buffer[pos++] = SEPARATOR_BYTE;
        }
    }
    
    memcpy(output_buffer, stack_buffer, pos);
    return (int)pos;
}
