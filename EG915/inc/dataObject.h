#ifndef __DATA_OBJECT_H__
#define __DATA_OBJECT_H__

#include <stdint.h>

#define MAX_RX_BUFF (64u)
#define MAX_TX_BUFF (128u)
#define MAX_PDP_ADDR (16u)

typedef char pdpAddr;

typedef enum
{
	EXCELENT,
	GOOD,
	BAD
} _sigQual;

typedef enum
{
	LONE = 1,
	LTWO,
	LTHREE,
	LFOUR,
	LFIVE,
	LSIX,
	LSEVEN
} _cidLevel;

static const char *pdpTypes[4] = {
	"IP",
	"IPV6",
	"IPV4V6",
	"Non-IP"};

typedef enum
{
	IP = 0,
	IPV6,
	IPV4V6,
	NON,
} _pdpType;

typedef enum
{
	DETACHED = 0,
	ATTACHED
} _pdpAttachStatus;

typedef enum
{
	OFF = 0,
	ON = 1
} _pdpContextState;

typedef enum
{
	SDISABLE = 0x00U,
	LSLEEPWBPSM = 0x01U,
	LSLEEPWBUART = 0x02U
} _sleepModes;

typedef enum
{
	MINIMUM = 0,
	FULL
} _ueFuncModes;

typedef enum
{
	NORESET = 0,
	FRESET,
} _ueFuncReset;

typedef enum
{
	MENOTSEARCH = 0,
	REGISTIRATION,
	MECURSEARCH,
	DENIED,
	UNKOWN,
	REGISTERED
} _gsmRegStatus;

typedef enum
{
	UNSOLICTED = 0,
	ENURC,
	ENURCWLOCINFO,
} _gsmURCStatus;

typedef enum
{
	OK = 0x00U,
	ERR = 0x01U,
	CME = 0x02U,
	TIMEOUT = 0x03U,
	BUSY = 0x04U,
	TRYAGAIN = 0x05U,
	PROCESSING = 0x06U
} MODSTATUS;

typedef enum
{
	CONE = 1,
	CTWO,
	CTHREE
} socketContextID;

typedef enum
{
	SZERO = 0,
	SONE,
	STWO,
	STHREE,
	SLFOUR,
	SFIVE,
} socketSocketID;

static const char *socketServiceTypes[4] = {
	"TCP",
	"UDP",
	"TCP LISTENER",
	"UDP SERVICE"};

typedef enum
{
	TCP,
	UDP,
	TCPLIST,
	UDPSER,
} socketServiceType;

typedef enum
{
	BUFFER = 0,
	DIRPUSH,
} socketAccessMode;

typedef enum
{
	CONTEXT = 0,
	SOCKET
} socketStatusQueryType;

typedef enum
{
	IDLE = 0,
	CONNECTING,
	CONNECTED,
	CLOSING,
	REMOTECLOSING,
	CLOSED,
} _socketStatus;

typedef enum
{
	GENERAL = 300,
	TCSQ = 300,
	TCGDCONT = 300,
	TCGACT = 150000,
	TQSCLK = 300,
	TCFUN = 15000,
	TCREG = 300,
	TCGATT = 75000,
	TQIOPEN = 300,
	TQISTATE = 300,
	TQISEND = 300,
	TQICLOSE = 300,

} CMDTIMEOUT;
typedef enum
{
	SEND_OK,
	SEND_FAIL,
	WAITING
} _sendStatus;
typedef struct
{
	char connAddr[24];
	uint16_t portAddr;
	socketContextID contextID;
	socketSocketID socketID;
	uint8_t localPort : 2;
	socketAccessMode accessMode;
	_socketStatus connectionStatus;
	_sendStatus lastSendStatus;
} _mTcp;

typedef struct
{
	_cidLevel cid;
	_pdpType type;
	char apn[12];
	_sigQual signalQuality;
	_sleepModes powerMode;
	_pdpContextState contextState;
	_ueFuncModes funcMode;
	_gsmRegStatus regStatus;
	_pdpAttachStatus attStatus;
	uint8_t isConnectedPDP;
} _mGSM;

typedef enum
{
	CSQ = 0x01U,
	CGDCONT,
	CGACT,
	QSCLK,
	CFUN,
	CREG,
	CGATT,
	QIOPEN,
	QISTATE,
	QISEND,
	QICLOSE,
} AVCMDLIST;

typedef struct
{
	uint8_t rx_buffer[MAX_RX_BUFF];
	// uint8_t plusRx_buffer[MAX_RX_BUFF];
	// uint8_t rxCmd_buffer[MAX_RX_BUFF];
	uint8_t cmd_buffer[MAX_TX_BUFF];
	MODSTATUS cmd_stat;
	uint8_t tx_buffer[MAX_TX_BUFF];
	uint8_t isreadyParse;
} _mBuff;

typedef struct
{
	_mTcp tcpConnection;
	_mGSM gsm;
	uint8_t cmeCode;

} _mProp;

typedef struct
{
	_mProp props;
	_mBuff buffer;

} _module;

#endif
