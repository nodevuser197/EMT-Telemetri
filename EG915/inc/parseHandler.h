#ifndef __PARSEHANDLER_H__
#define __PARSEHANDLER_H__

#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "dataObject.h"
// #include "commands.h"

// GENEL KOMUTLAR ICIN PARSER
MODSTATUS parseCSQ(_module *module);
MODSTATUS parseCGDCONT(_module *module);
MODSTATUS parseCGACT(_module *module);
MODSTATUS parseQSCLK(_module *module);
MODSTATUS parseCFUN(_module *module);
MODSTATUS parseCREG(_module *module);
MODSTATUS parseCGATT(_module *module);
MODSTATUS parseCME(_module *module);

// TCP KOMUTLAR ICIN PARSER
MODSTATUS parseQISTATE(_module *module);
MODSTATUS parseQIOPEN(_module *module);
MODSTATUS parseQISEND(_module *module);
MODSTATUS parseQICLOSE(_module *module);

// GENEL KOMUTLAR CMD_BUFF OLUSTURMA
MODSTATUS createCGDCONT(_module *module);
MODSTATUS createCGACT(_module *module);
MODSTATUS createQSCLK(_module *module);
MODSTATUS createCFUN(_module *module, _ueFuncReset reset);
MODSTATUS createCREG(_module *module, _gsmURCStatus urcStatus);
MODSTATUS createCGATT(_module *module);
MODSTATUS createCSQ(_module *module);

// QUERY KOMUTLAR CMD_BUFF OLUSTURMA
MODSTATUS queryCGDCONT(_module *module);
MODSTATUS queryCGACT(_module *module);
MODSTATUS queryQSCLK(_module *module);
MODSTATUS queryCFUN(_module *module);
MODSTATUS queryCREG(_module *module);
MODSTATUS queryCGATT(_module *module);

// TCP KOMUTLAR CMD_BUFF OLUSTURMA
MODSTATUS createQISTATE(_module *module);
MODSTATUS createQIOPEN(_module *module);
MODSTATUS createQISEND(_module *module, const char *data, uint16_t length);
MODSTATUS createQICLOSE(_module *module);

// TCP QUERY KOMUTLAR CMD_BUFF OLUSTURMA
MODSTATUS queryQISTATE(_module *module);

// GENEL KOMUTLAR ICIN DEGER BELIRLEME
void setCGACT(_module *module, _pdpContextState state);
void setQSCLK(_module *module, _sleepModes mode);
void setCFUN(_module *module, _ueFuncModes mode);
void setREG(_module *module, _gsmRegStatus status);
void setCGATT(_module *module, _pdpAttachStatus status);

// GSM Parametrelerinin modüle girişi
void initGSM(_module *module, _cidLevel cid, _pdpType type, char *apn);

// TCP Parametrelerini modüle girişi
void initTCP(_module *module, char *tcpaAddr, uint16_t portAddr, socketContextID context, socketSocketID socket, uint8_t localPort, socketAccessMode mode);

#endif
