#include "genericHandler.h"
UART_HandleTypeDef *egUart = NULL;

void initEG915Uart(_module *module, UART_HandleTypeDef *huart, uint32_t baudRate)
{
    egUart = huart; // setEG915Uart fonksiyonunun işlevini buraya dahil ettik
    egUart->Init.BaudRate = baudRate;
    if (HAL_UART_Init(egUart) != HAL_OK)
    {
        // Initialization Error
        // Error_Handler();
        while (1)
        {
        }
    }
}

uint8_t waitForPrompt(_module *module, uint32_t timeout_ms)
{
    uint32_t start_time = HAL_GetTick();

    while ((HAL_GetTick() - start_time) < timeout_ms)
    {
        if (strstr((char *)module->buffer.rx_buffer, ">") != NULL)
        {
            return 1;
        }
        HAL_Delay(10);
    }
    return 0;
}

void sendBinaryData(_module *module, uint8_t *data, uint16_t length)
{
    HAL_UART_Transmit(egUart, data, length, 1000);
}

void receiveParser(_module *module, uint16_t Size)
{
    // RX hot-path'te dinamik bellek kullanmamak için yığın tamponu;
    // rx_buffer sabit boyutlu olduğundan Size'ı tampona göre kırparak over-read'i önle
    char tempRxBuffer[MAX_RX_BUFF + 1];
    if (Size > sizeof(module->buffer.rx_buffer))
    {
        Size = (uint16_t)sizeof(module->buffer.rx_buffer);
    }
    {
        memcpy(tempRxBuffer, module->buffer.rx_buffer, Size);
        tempRxBuffer[Size] = '\0'; // Null-terminate the string
        if (strstr(tempRxBuffer, "OK\r\n") != NULL)
        {
            module->buffer.cmd_stat = OK;
        }
        else if (strstr(tempRxBuffer, "ERROR\r\n") != NULL)
        {
            module->buffer.cmd_stat = ERR;
        }
        else if (strstr(tempRxBuffer, "+CME ERROR:\r\n") != NULL)
        {
            module->buffer.cmd_stat = CME;
            module->buffer.isreadyParse = 1;
            // size_t copySize = Size < MAX_RX_BUFF - 1 ? Size : MAX_RX_BUFF - 1;
            // memcpy(module->buffer.plusRx_buffer, tempRxBuffer, copySize);
            // module->buffer.plusRx_buffer[copySize] = '\0'; // Null-terminate the destination buffer
        }
        else if (strstr(tempRxBuffer, "+CSQ:") != NULL)
        {
            module->buffer.isreadyParse = 1;
        }
        else if (strstr(tempRxBuffer, "+CGDCONT:") != NULL)
        {
            module->buffer.isreadyParse = 1;
        }
        else if (strstr(tempRxBuffer, "+CGACT:") != NULL)
        {
            module->buffer.isreadyParse = 1;
        }
        else if (strstr(tempRxBuffer, "+QSCLK:") != NULL)
        {
            module->buffer.isreadyParse = 1;
        }
        else if (strstr(tempRxBuffer, "+CFUN:") != NULL)
        {
            module->buffer.isreadyParse = 1;
        }
        else if (strstr(tempRxBuffer, "+CREG:") != NULL)
        {
            module->buffer.isreadyParse = 1;
        }
        else if (strstr(tempRxBuffer, "+CGATT:") != NULL)
        {
            module->buffer.isreadyParse = 1;
        }
        else if (strstr(tempRxBuffer, "SEND OK") != NULL)
        {
            module->buffer.cmd_stat = OK;
        }
        else if (strstr(tempRxBuffer, "SEND FAIL") != NULL)
        {
            module->buffer.cmd_stat = ERR;
        }
    }
    receiveIdleHandler(module); // Yeni veri alımı için UART'ı tekrar Idle Line'a ayarla
    // if (strstr((char *)rxBuffer, "OK\r\n") != NULL)
    // {
    //   // OK\r\n bulundu, bu durumda yapılacak işlemler
    //   // (örnek LED yakma, loglama vs.)
    // 	yesSir = 1;
    // }

    // // Kullanıldıktan sonra buffer'ı temizlemek isterseniz:
    // // memset(rxBuffer, 0, sizeof(rxBuffer));

    // // Yeni veri alımı için UART'ı tekrar Idle Line'a ayarla
    // HAL_UARTEx_ReceiveToIdle_IT(&huart2, rxBuffer, sizeof(rxBuffer));
}

void receiveParserInit(_module *module)
{
    module->buffer.isreadyParse = 0;
    memset(module->buffer.rx_buffer, 0, sizeof(module->buffer.rx_buffer));
    memset(module->buffer.tx_buffer, 0, sizeof(module->buffer.tx_buffer));
    memset(module->buffer.cmd_buffer, 0, sizeof(module->buffer.cmd_buffer));
}
void receiveIdleHandler(_module *module)
{
    HAL_UARTEx_ReceiveToIdle_IT(egUart, module->buffer.rx_buffer, sizeof(module->buffer.rx_buffer));
}

void sendCommandHandler(_module *module)
{
    module->buffer.isreadyParse = 0;
    memset(module->buffer.rx_buffer, 0, sizeof(module->buffer.rx_buffer));
    module->buffer.cmd_stat = BUSY;
    HAL_UART_Transmit(egUart, module->buffer.tx_buffer, strlen((char *)module->buffer.tx_buffer), 1000);
    // HAL_Delay(1000); // Gecikme süresi, gerekirse ayarlayın
}

void sendDataHandler(_module *module, char *data)
{
    module->buffer.isreadyParse = 0;
    memset(module->buffer.rx_buffer, 0, sizeof(module->buffer.rx_buffer));
    module->buffer.cmd_stat = BUSY;
    HAL_UART_Transmit(egUart, (uint8_t *)data, strlen(data), 1000);
    // HAL_Delay(1000); // Gecikme süresi, gerekirse ayarlayın
}
uint32_t getTimeOut(AVCMDLIST _cmdType)
{
    switch (_cmdType)
    {
    case CGDCONT:
        return TCGDCONT;
        break;
    case CGACT:
        return TCGACT;
        break;
    case QSCLK:
        return TQSCLK;
        break;
    case CFUN:
        return TCFUN;
        break;
    case CREG:
        return TCREG;
        break;
    case CGATT:
        return TCGATT;
        break;
    case QISTATE:
        return TQISTATE;
        break;
    default:
        return GENERAL;
        break;
    }
}
void tcpCMDHandler(_module *module, uint16_t size, AVCMDLIST commandType)
{
    switch (commandType)
    {
    case QISTATE:
        createQISTATE(module);
        break;
    case QIOPEN:
        createQIOPEN(module);
        break;
    case QISEND:
        createQISEND(module, NULL, size);
        break;
    case QICLOSE:
        createQICLOSE(module);
        break;
    default:
        while (1)
        {
            /**
             * Operasyonel Hata
             */
        }
        break;
    }
    sendCommandHandler(module);
}
void generalCMDHandler(_module *module, AVCMDLIST commandType)
{
    switch (commandType)
    {
    case CSQ:
        createCSQ(module);
        break;
    case CGDCONT:
        createCGDCONT(module);
        break;
    case CGACT:
        createCGACT(module);
        break;
    case QSCLK:
        createQSCLK(module);
        break;
    case CFUN:
        createCFUN(module, module->props.gsm.funcMode);
        break;
    case CREG:
        createCREG(module, module->props.gsm.regStatus);
        break;
    case CGATT:
        createCGATT(module);
        break;
    default:
        while (1)
        {
            /**
             * Operasyonel Hata
             */
        }
        break;
    }
    // SİSTEME ÖZGÜ KURTARMA KOMUTLARI
    sendCommandHandler(module);
    generalOperationHandler(module, commandType);
    if ((module->buffer.cmd_stat == TIMEOUT) && (module->props.cmeCode != 0))
    {
        if (commandType == CGACT)
        {
            createCGDCONT(module);
            sendCommandHandler(module);
        }
        else if (commandType == CGDCONT)
        {
            commandQueryHandler(module, CSQ);
        }
    }
}

void generalOperationHandler(_module *module, AVCMDLIST commandType)
{
    const uint32_t TIMEOUT_MAX = getTimeOut(commandType);

    uint32_t start_time = HAL_GetTick();

    while (1)
    {
        if (module->buffer.cmd_stat == OK)
        {
            break;
        }

        // Timeout kontrolü
        if ((HAL_GetTick() - start_time) > TIMEOUT_MAX)
        {
            module->buffer.cmd_stat = TIMEOUT;
            checkCMETimeoutReason(module);
            break;
        }

        // CPU yükünü azaltmak için kısa bir bekleme
        HAL_Delay(1);
    }

    // Timeout durumunda işlemi atla
    if (module->buffer.cmd_stat == TIMEOUT)
    {
        // Timeout durumunda gerekli işlemler yapılabilir
        if (commandType < QIOPEN)
        {
        }
        return;
    }
}

void responseCMDParseHandler(_module *module, AVCMDLIST commandType)
{
    switch (commandType)
    {
    case CSQ:
        parseCSQ(module);
        break;
    case CGDCONT:
        parseCGDCONT(module);
        break;
    case CGACT:
        parseCGACT(module);
        break;
    case QSCLK:
        parseQSCLK(module);
        break;
    case CFUN:
        parseCFUN(module);
        break;
    case CREG:
        parseCREG(module);
        break;
    case CGATT:
        parseCGATT(module);
        break;
    case QISTATE:
        parseQISTATE(module);
        break;
    default:
        while (1)
        {
            /**
             * Operasyonel Hata
             */
        }
        break;
    }
}

void checkCMETimeoutReason(_module *module)
{
    HAL_Delay(10);
    if (strstr((char *)module->buffer.rx_buffer, "+CME ERROR:") != NULL)
    {
        // module->buffer.cmd_stat = CME;
        parseCME(module);
    }
}

void commandQueryHandler(_module *module, AVCMDLIST commandType)
{
    switch (commandType)
    {
    case CGDCONT:
        queryCGDCONT(module);
        break;
    case CGACT:
        queryCGACT(module);
        break;
    case QSCLK:
        queryQSCLK(module);
        break;
    case CFUN:
        queryCFUN(module);
        break;
    case CREG:
        queryCREG(module);
        break;
    case CGATT:
        queryCGATT(module);
        break;
    case QISTATE:
        queryQISTATE(module);
        break;
    default:
        while (1)
        {
            /**
             * Operasyonel Hata
             */
        }
        break;
    }
    sendCommandHandler(module);
    const uint32_t TIMEOUT_MAX = getTimeOut(commandType);

    uint32_t start_time = HAL_GetTick();

    while (1)
    {
        if (module->buffer.cmd_stat == OK)
        {
            break;
        }

        // Timeout kontrolü
        if ((HAL_GetTick() - start_time) > TIMEOUT_MAX)
        {
            module->buffer.cmd_stat = TIMEOUT;
            checkCMETimeoutReason(module);
            break;
        }

        // CPU yükünü azaltmak için kısa bir bekleme
        HAL_Delay(1);
    }

    // Timeout durumunda işlemi atla
    if (module->buffer.cmd_stat == TIMEOUT)
    {
        // Timeout durumunda gerekli işlemler yapılabilir
        if (commandType < QIOPEN)
        {
            generalCMDHandler(module, commandType);
        }
        else
        {
            tcpCMDHandler(module, 0, QIOPEN);
        }
        return;
    }

    responseCMDParseHandler(module, commandType);
}

void setENSys(uint8_t state)
{
    if (state == 1)
    {
        HAL_GPIO_WritePin(EN_GPIO_Port, EN_Pin, GPIO_PIN_SET);
    }
    else
    {
        HAL_GPIO_WritePin(EN_GPIO_Port, EN_Pin, GPIO_PIN_RESET);
    }
}
void pulsePWRSys(uint16_t pwrKeyTime)
{
    HAL_Delay(50);
    HAL_GPIO_WritePin(PWR_GPIO_Port, PWR_Pin, GPIO_PIN_SET);
    HAL_Delay(pwrKeyTime);
    HAL_GPIO_WritePin(PWR_GPIO_Port, PWR_Pin, GPIO_PIN_RESET);
    HAL_Delay(50);
}
void pulsePSMSys(uint16_t psmTime)
{
    HAL_Delay(50);
    HAL_GPIO_WritePin(PSM_INT_GPIO_Port, PSM_INT_Pin, GPIO_PIN_SET);
    HAL_Delay(psmTime);
    HAL_GPIO_WritePin(PSM_INT_GPIO_Port, PSM_INT_Pin, GPIO_PIN_RESET);
    HAL_Delay(50);
}
void pulseRSTSys(uint16_t resetTime)
{
    HAL_Delay(50);
    HAL_GPIO_WritePin(RESET_GPIO_Port, RESET_Pin, GPIO_PIN_SET);
    HAL_Delay(resetTime);
    HAL_GPIO_WritePin(RESET_GPIO_Port, RESET_Pin, GPIO_PIN_RESET);
    HAL_Delay(50);
}

void operationalInit(_module *module, _cidLevel cid, _pdpType type, char *apn, char *tcpaAddr, uint16_t portAddr, socketContextID context, socketSocketID socket, uint8_t localPort, socketAccessMode mode)
{

    // GSM parametrelerini ayarla
    initGSM(module, cid, type, apn);
    // TCP parametrelerini ayarla
    initTCP(module, tcpaAddr, portAddr, context, socket, localPort, mode);
    // UART'ı başlat
    initEG915Uart(module, egUart, 115200); // Baud rate'i ihtiyaca göre ayarlayın
    // Başlangıçta modülü dinleme moduna al
    receiveParserInit(module);
    receiveIdleHandler(module); // UART'ı dinleme moduna al
    setENSys(1);                // EN pinini HIGH yap
    pulsePWRSys(2000);          // PWRKEY pinine 2 saniye HIGH yap
    if (strstr((char *)module->buffer.rx_buffer, "RDY") != NULL)
    {
        HAL_GPIO_WritePin(LED1_GPIO_Port, LED1_Pin, GPIO_PIN_SET); // LED1'i yak
    }
    else
    {
        HAL_GPIO_WritePin(LED2_GPIO_Port, LED2_Pin, GPIO_PIN_SET); // LED2'yi yak
    }
    parseCFUN(module); // Modülün fonksiyon modunu sorgula
    if (module->props.gsm.funcMode == 0)
    {
        setCFUN(module, 1);              // Modülü tam fonksiyon moduna al
        generalCMDHandler(module, CFUN); // CFUN komutunu gönder
    }

    generalCMDHandler(module, CGDCONT);   // CGDCONT komutunu gönder
    generalCMDHandler(module, CGACT);     // CGACT komutunu gönder
    commandQueryHandler(module, CGDCONT); // CGDCONT durumunu sorgula
    tcpCMDHandler(module, 0, QIOPEN);     // QIOPEN komutunu gönder
    commandQueryHandler(module, QISTATE); // QISTATE durumunu sorgula
    if (module->props.tcpConnection.connectionStatus != CONNECTED)
    {
        while (1)
        {
            // HATA İŞLEME KODU EKLENECEK
        }
    }
}
