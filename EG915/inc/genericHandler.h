// genericHandler.h dosyası
#ifndef __GENERICHANDLER_H__
#define __GENERICHANDLER_H__
#include "main.h"
#include "parseHandler.h"

#define EN_Pin GPIO_PIN_14
#define EN_GPIO_Port GPIOB

#define PWR_Pin GPIO_PIN_15
#define PWR_GPIO_Port GPIOB

#define PSM_INT_Pin GPIO_PIN_13
#define PSM_INT_GPIO_Port GPIOB

extern UART_HandleTypeDef *egUart;

void initEG915Uart(_module *module, UART_HandleTypeDef *huart, uint32_t baudRate);

void receiveParser(_module *module, uint16_t Size);
void receiveParserInit(_module *module);
void receiveIdleHandler(_module *module);

void sendCommandHandler(_module *module);
void sendDataHandler(_module *module, char *data);

// Yeni eklenen fonksiyonlar
uint8_t waitForPrompt(_module *module, uint32_t timeout_ms);
void sendBinaryData(_module *module, uint8_t *data, uint16_t length);

void tcpCMDHandler(_module *module, uint16_t size, AVCMDLIST commandType);
void generalCMDHandler(_module *module, AVCMDLIST commandType);
void responseCMDParseHandler(_module *module, AVCMDLIST commandType);
void commandQueryHandler(_module *module, AVCMDLIST commandType);
void generalOperationHandler(_module *module, AVCMDLIST commandType);
void checkCMETimeoutReason(_module *module);

void operationalInit(_module *module, _cidLevel cid, _pdpType type, char *apn, char *tcpaAddr, uint16_t portAddr, socketContextID context, socketSocketID socket, uint8_t localPort, socketAccessMode mode);
void setENSys(uint8_t state);
void pulsePWRSys(uint16_t pwrKeyTime);
void pulsePSMSys(uint16_t psmTime);
void pulseRSTSys(uint16_t resetTime);

#endif
