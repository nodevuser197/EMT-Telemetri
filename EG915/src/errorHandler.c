#include "errorHandler.h"

#include <stdio.h>
#include <string.h>

void getErrorHandler(char *recBuff, uint16_t buffSize, uint16_t err_t)
{
    // Bu pointer, case içinde uygun hata mesajına atanacak
    const char *msg = NULL;

    switch (err_t)
    {
    case 3:
        msg = "Operation not allowed";
        break;
    case 4:
        msg = "Operation not supported";
        break;
    case 10:
        msg = "USIM not inserted";
        break;
    case 13:
        msg = "USIM failure";
        break;
    case 14:
        msg = "USIM busy";
        break;
    case 22:
        msg = "Not found";
        break;
    case 24:
        msg = "Text overlong";
        break;
    case 49:
        msg = "Execution not supported";
        break;
    case 50:
        msg = "Execution failed";
        break;
    case 51:
        msg = "AT command no memory";
        break;
    case 52:
        msg = "Option not supported";
        break;
    case 53:
        msg = "Parameter invalid";
        break;
    case 58:
        msg = "Invalid command line";
        break;
    case 111:
        msg = "PLMN not allowed";
        break;
    case 112:
        msg = "Location area not allowed";
        break;
    case 113:
        msg = "Roaming not allowed in this location area";
        break;
    case 132:
        msg = "Service option not supported";
        break;
    case 133:
        msg = "Requested service option not subscribed";
        break;
    case 149:
        msg = "PDP authentication failure";
        break;
    case 160:
        msg = "AT command cannot actioned";
        break;
    case 264:
        msg = "USIM verification failed";
        break;
    case 265:
        msg = "USIM unblock failed";
        break;
    case 301:
        msg = "SMS service reserved";
        break;
    case 302:
        msg = "Operation not allowed";
        break;
    case 304:
        msg = "Invalid PDU parameter";
        break;
    case 305:
        msg = "Invalid TXT parameter";
        break;
    case 310:
        msg = "USIM not inserted";
        break;
    case 311:
        msg = "USIM pin required";
        break;
    case 312:
        msg = "PH USIM pin required";
        break;
    case 313:
        msg = "USIM failed";
        break;
    case 314:
        msg = "USIM busy";
        break;
    case 315:
        msg = "USIM wrong";
        break;
    case 332:
        msg = "Network timeout";
        break;
    case 517:
        msg = "Invalid PDU character";
        break;

    default:
        msg = "Unknown error";
        break;
    }


    if (msg != NULL)
    {
        snprintf(recBuff, buffSize, "Hata %s", msg);
    }
    else
    {
        if (buffSize > 0)
        {
            recBuff[0] = '\0';
        }
    }
}
