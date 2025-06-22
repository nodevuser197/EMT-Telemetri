#ifndef __COMMANDS_H__
#define __COMMANDS_H__

typedef char AT_COMMAND;

// Not: const-correct ve `static` — header birden fazla .c'ye dahil edilse bile
// "multiple definition" linker hatası oluşmaz, string literal'ler salt-okunur.

// TEMEL FONKSİYONLAR LİSTESİ

static const AT_COMMAND *const standartCmd = "AT";
static const AT_COMMAND *const sigQuality = "CSQ";
static const AT_COMMAND *const pdpContext = "CGDCONT";
static const AT_COMMAND *const pdpContextHandler = "CGACT";
static const AT_COMMAND *const cfgSleepMode = "QSCLK";
static const AT_COMMAND *const cfgUEFun = "CFUN";
static const AT_COMMAND *const gsmRegStat = "CREG";
static const AT_COMMAND *const pdpPSStat = "CGATT";


// TCP FONKSİYONLAR LİSTESİ

static const AT_COMMAND *const openSocket = "QIOPEN";
static const AT_COMMAND *const socketStatus = "QISTATE";
static const AT_COMMAND *const sendData = "QISEND";
static const AT_COMMAND *const closeSocket = "QICLOSE";

#endif
