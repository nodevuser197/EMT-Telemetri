#include "parseHandler.h"

MODSTATUS parseCSQ(_module *module)
{
	uint8_t tempVal;
	if (sscanf((char *)module->buffer.rx_buffer, "+CSQ: %hhu", &tempVal) == 1)
	{
		if (tempVal < 15)
		{
			module->props.gsm.signalQuality = EXCELENT;
		}
		else if ((15 <= tempVal) && (tempVal < 40))
		{
			module->props.gsm.signalQuality = GOOD;
		}
		else if ((50 <= tempVal) && (tempVal < 100))
		{
			module->props.gsm.signalQuality = BAD;
		}
		return OK;
	}
	else
	{
		return TRYAGAIN;
	}
}

MODSTATUS parseCGDCONT(_module *module)
{
	uint8_t tempCid = 0;
	char pdpType[12] = {0};
	char apn[16] = {0};
	char pdpAddr[40] = {0};

	// Yanıt formatı: +CGDCONT: <cid>,"<type>","<apn>","<pdp_addr>",...
	// Genişlik sınırlı, tırnak farkında ayrıştırma (yığın tamponu, heap yok)
	int parsed = sscanf((char *)module->buffer.rx_buffer,
						"+CGDCONT: %hhu,\"%11[^\"]\",\"%15[^\"]\",\"%39[^\"]\"",
						&tempCid, pdpType, apn, pdpAddr);
	if (parsed < 1)
	{
		return TRYAGAIN;
	}

	// PDP adresi yoksa ya da 0.0.0.0 ise bağlantı henüz kurulmamış demektir
	if (pdpAddr[0] == '\0' || strcmp(pdpAddr, "0.0.0.0") == 0)
	{
		module->props.gsm.isConnectedPDP = 0;
		return TRYAGAIN;
	}

	module->props.gsm.isConnectedPDP = 1;
	return OK;
}

MODSTATUS parseCGACT(_module *module)
{
	uint8_t cid = 0;
	uint8_t status = 0;
	if (sscanf((char *)module->buffer.rx_buffer, "+CGACT: %hhu,%hhu", &cid, &status) == 2)
	{
		module->props.gsm.contextState = (status == 1) ? ON : OFF;
		return OK;
	}
	else
	{
		return ERR;
	}
}

MODSTATUS parseQSCLK(_module *module)
{
	uint8_t temp = 0;
	if (sscanf((char *)module->buffer.rx_buffer, "+QSCLK: %hhu", &temp) == 1)
	{
		module->props.gsm.powerMode = (_sleepModes)temp;
		return OK;
	}
	else
	{
		return ERR;
	}
}

MODSTATUS parseCFUN(_module *module)
{
	uint8_t temp = 0;
	if (sscanf((char *)module->buffer.rx_buffer, "+CFUN: %hhu", &temp) == 1)
	{
		module->props.gsm.funcMode = (_ueFuncModes)temp;
		return OK;
	}
	else
	{
		return ERR;
	}
}

MODSTATUS parseCREG(_module *module)
{
	uint8_t tempUrC = 0;
	uint8_t tempReg = 0;
	if (sscanf((char *)module->buffer.rx_buffer, "+CREG: %hhu,%hhu", &tempUrC, &tempReg) == 2)
	{
		module->props.gsm.regStatus = (_gsmRegStatus)tempReg;
		return OK;
	}
	else
	{
		return ERR;
	}
}

MODSTATUS parseCGATT(_module *module)
{
	uint8_t temp = 0;
	if (sscanf((char *)module->buffer.rx_buffer, "+CGATT: %hhu", &temp) == 1)
	{
		module->props.gsm.attStatus = (_pdpAttachStatus)temp;
		return OK;
	}
	else
	{
		return ERR;
	}
}

MODSTATUS createCGDCONT(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	// Buffer'a AT komutunu formatlayarak yazın
	snprintf((char *)module->buffer.tx_buffer, 128, "AT+CGDCONT=%d,\"%s\",\"%s\"\r\n",
			 module->props.gsm.cid,
			 pdpTypes[module->props.gsm.type],
			 module->props.gsm.apn);
	return OK;
}

MODSTATUS parseCME(_module *module)
{
	uint8_t cmeCode = 0;
	if (sscanf((char *)module->buffer.rx_buffer, "+CME ERROR: %hhu", &cmeCode) == 1)
	{
		module->props.cmeCode = cmeCode;
		return OK;
	}
	else
	{
		return ERR;
	}
}

MODSTATUS createCGACT(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+CGACT=%d,%d\r\n",
			 module->props.gsm.cid,
			 module->props.gsm.contextState);
	return OK;
}
MODSTATUS createQSCLK(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+QSCLK=%d\r\n",
			 module->props.gsm.powerMode);
	return OK;
}
MODSTATUS createCFUN(_module *module, _ueFuncReset reset)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+CFUN=%d,%d\r\n",
			 module->props.gsm.funcMode,
			 reset);
	return OK;
}

MODSTATUS createCSQ(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+CSQ\r\n");
	return OK;
}

MODSTATUS createCREG(_module *module, _gsmURCStatus urcStatus)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	// CREG set komutu tek parametre alır: AT+CREG=<n>
	snprintf((char *)module->buffer.tx_buffer, 128, "AT+CREG=%d\r\n",
			 urcStatus);
	return OK;
}

MODSTATUS createCGATT(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+CGATT=%d\r\n",
			 module->props.gsm.attStatus);
	return OK;
}

// TCP KOMUT PARSERLARI
MODSTATUS parseQISTATE(_module *module)
{
	uint8_t contextID, connectID, serverType, ipAddress, remotePort, localPort, socketState;

	if (strstr((char *)module->buffer.rx_buffer, "+QISTATE:") != NULL)
	{
		if (sscanf((char *)module->buffer.rx_buffer, "+QISTATE: %hhu,%hhu,%hhu,%hhu,%hhu,%hhu,%hhu",
				   &contextID, &connectID, &serverType, &ipAddress, &remotePort, &localPort, &socketState) == 7)
		{
			module->props.tcpConnection.contextID = contextID;
			module->props.tcpConnection.socketID = connectID;
			module->props.tcpConnection.connectionStatus = socketState;
			return OK;
		}
	}
	return ERR;
}

MODSTATUS parseQIOPEN(_module *module)
{
	uint8_t socketID, result;

	// İki format olabilir: direkt geri dönüş veya URC
	if (strstr((char *)module->buffer.rx_buffer, "+QIOPEN:") != NULL)
	{
		if (sscanf((char *)module->buffer.rx_buffer, "+QIOPEN: %hhu,%hhu", &socketID, &result) == 2)
		{
			module->props.tcpConnection.socketID = socketID;
			module->props.tcpConnection.connectionStatus = result;
			return (result == 0) ? OK : ERR;
		}
	}

	// Başarılı yanıt sadece OK olabilir
	if (strstr((char *)module->buffer.rx_buffer, "OK") != NULL)
	{
		return OK;
	}

	return TRYAGAIN;
}

MODSTATUS parseQISEND(_module *module)
{
	uint8_t sentLength;

	// QISEND yanıtı
	if (strstr((char *)module->buffer.rx_buffer, "SEND OK") != NULL)
	{
		module->props.tcpConnection.lastSendStatus = SEND_OK;
		return OK;
	}
	else if (strstr((char *)module->buffer.rx_buffer, "SEND FAIL") != NULL)
	{
		module->props.tcpConnection.lastSendStatus = SEND_FAIL;
		return ERR;
	}
	else if (strstr((char *)module->buffer.rx_buffer, ">") != NULL)
	{
		// Veri gönderme hazır işareti
		return WAITING;
	}

	return TRYAGAIN;
}

MODSTATUS parseQICLOSE(_module *module)
{
	if (strstr((char *)module->buffer.rx_buffer, "OK") != NULL)
	{
		module->props.tcpConnection.connectionStatus = CLOSED;
		return OK;
	}
	else if (strstr((char *)module->buffer.rx_buffer, "ERROR") != NULL)
	{
		return ERR;
	}

	return TRYAGAIN;
}

// TCP KOMUTLARI İÇİN CREATE FONKSİYONLARI
MODSTATUS createQISTATE(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+QISTATE=%d,%d\r\n",
			 1, // Query type: 1 for socket status
			 module->props.tcpConnection.socketID);
	return OK;
}

MODSTATUS createQIOPEN(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+QIOPEN=%d,%d,\"%s\",\"%s\",%d,%d,%d\r\n",
			 module->props.tcpConnection.contextID,
			 module->props.tcpConnection.socketID,
			 "TCP",
			 module->props.tcpConnection.connAddr,
			 module->props.tcpConnection.portAddr,
			 module->props.tcpConnection.localPort,
			 module->props.tcpConnection.accessMode);
	return OK;
}

MODSTATUS createQISEND(_module *module, const char *data, uint16_t length)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	if (data == NULL)
	{
		// Sadece komut başlığını gönder, veri daha sonra gönderilecek
		snprintf((char *)module->buffer.tx_buffer, 128, "AT+QISEND=%d,%d\r\n",
				 module->props.tcpConnection.socketID,
				 length);
	}
	else
	{
		// Doğrudan komut ve veriyi hazırla
		snprintf((char *)module->buffer.tx_buffer, 128, "AT+QISEND=%d,%d,%s\r\n",
				 module->props.tcpConnection.socketID,
				 length,
				 data);
	}
	return OK;
}

MODSTATUS createQICLOSE(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+QICLOSE=%d\r\n",
			 module->props.tcpConnection.socketID);
	return OK;
}

// QUERY KOMUTLARI İÇİN FONKSIYONLAR
MODSTATUS queryCGDCONT(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+CGDCONT?\r\n");
	return OK;
}

MODSTATUS queryCGACT(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+CGACT?\r\n");
	return OK;
}

MODSTATUS queryQSCLK(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+QSCLK?\r\n");
	return OK;
}

MODSTATUS queryCFUN(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+CFUN?\r\n");
	return OK;
}

MODSTATUS queryCREG(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+CREG?\r\n");
	return OK;
}

MODSTATUS queryCGATT(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+CGATT?\r\n");
	return OK;
}

MODSTATUS queryQISTATE(_module *module)
{
	// Önce buffer'ı sıfırla
	memset(module->buffer.tx_buffer, 0, 128);

	snprintf((char *)module->buffer.tx_buffer, 128, "AT+QISTATE?\r\n");
	return OK;
}

// BELLEK AYIRMA VE SETTERS
void setCGACT(_module *module, _pdpContextState state)
{
	module->props.gsm.contextState = state;
}

void setQSCLK(_module *module, _sleepModes mode)
{
	module->props.gsm.powerMode = mode;
}

void setCFUN(_module *module, _ueFuncModes mode)
{
	module->props.gsm.funcMode = mode;
}

void setREG(_module *module, _gsmRegStatus status)
{
	module->props.gsm.regStatus = status;
}

void setCGATT(_module *module, _pdpAttachStatus status)
{
	module->props.gsm.attStatus = status;
}

// BAŞLATMA FONKSİYONLARI
void initGSM(_module *module, _cidLevel cid, _pdpType type, char *apn)
{
	module->props.gsm.cid = cid;
	module->props.gsm.type = type;

	// APN için sınırlı boyutta kopyalama (12 karakter sınırı)
	if (apn != NULL)
	{
		strncpy(module->props.gsm.apn, apn, sizeof(module->props.gsm.apn) - 1);
		module->props.gsm.apn[sizeof(module->props.gsm.apn) - 1] = '\0'; // Null-terminator garantile
	}
}

void initTCP(_module *module, char *tcpaAddr, uint16_t portAddr, socketContextID context, socketSocketID socket, uint8_t localPort, socketAccessMode mode)
{
	// IP adresi için kopyalama
	if (tcpaAddr != NULL)
	{
		strncpy(module->props.tcpConnection.connAddr, tcpaAddr, sizeof(module->props.tcpConnection.connAddr) - 1);
		module->props.tcpConnection.connAddr[sizeof(module->props.tcpConnection.connAddr) - 1] = '\0'; // Null-terminator garantile
	}

	module->props.tcpConnection.portAddr = portAddr;
	module->props.tcpConnection.contextID = context;
	module->props.tcpConnection.socketID = socket;
	module->props.tcpConnection.localPort = localPort;
	module->props.tcpConnection.accessMode = mode;
	module->props.tcpConnection.connectionStatus = CLOSED;
}
