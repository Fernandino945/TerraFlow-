# Prueba de hardware del nodo ESP32

La suite de backend no necesita hardware. Esta prueba valida la integración final
con un ESP32, un sensor DS18B20, un sensor capacitivo de humedad y un módulo de
relé activo en bajo.

## Conexiones

| Componente | ESP32 |
|---|---|
| DS18B20 VCC | 3V3 |
| DS18B20 GND | GND |
| DS18B20 DQ | GPIO 4 |
| Resistencia pull-up | 4.7 kOhm entre DQ y 3V3 |
| Sensor de humedad VCC | 3V3 |
| Sensor de humedad GND | GND |
| Sensor de humedad SIG | GPIO 34 |
| Relé IN1 | GPIO 26 |
| Relé VCC/GND | Fuente compatible del módulo y GND común |

No conectes una válvula de tensión de red durante la primera prueba. Usa un LED
o una carga de baja tensión y confirma que el relé es activo en bajo.

## Preparación

1. Crea `secrets.h` y `root_ca.h` en la misma carpeta que el `sketch.ino` que
   vas a compilar. Sigue la
   [guía de configuración del nodo en el README](../../README.md#conectar-y-configurar-el-nodo-esp32-opcional):
   ahí se explica cómo rellenar Wi-Fi, `BACKEND_BASE`, `NODE_API_KEY` y el
   certificado raíz PEM. No publiques estos archivos ni uses
   `client.setInsecure()` en producción.
2. Abre el sketch adecuado en Arduino IDE o el proyecto en Wokwi.
3. Instala las librerías listadas en `libraries.txt`.
4. Selecciona una placa ESP32 Dev Module y carga el firmware.

## Prueba paso a paso

1. Abre el monitor serial a **115200 baudios**.
2. Confirma `¡Conectado a la red Wi-Fi!` y la hora sincronizada.
3. Ejecuta `cal show`; para calibrar usa `cal dry`, luego `cal wet`, y verifica
   los valores con `cal show`.
4. Confirma cada 15 segundos una línea `HEARTBEAT -> 200` con
   `"desired_status":"closed"` cuando la válvula está cerrada.
5. Abre la válvula desde el dashboard y confirma en el siguiente heartbeat
   `desired_status:"open"` y la activación del relé.
6. Cierra la válvula desde el dashboard y confirma `desired_status:"closed"`.
7. Con el relé aún sin la válvula conectada, ejecuta `s` y confirma que el relé
   se activa y que, aproximadamente 10 segundos después, aparece
   `Prueba Serial finalizada: cierre automatico correcto.`. Usa `p` para consultar
   el estado y `c` para cerrar manualmente en cualquier momento.
8. Repite la prueba `s` tres veces, dejando el relé reposar unos segundos entre
   ciclos. No conectes todavía la fuente de 12 V ni agua durante esta fase.
9. Después de validar el relé sin carga, conecta la potencia de 12 V con la
   alimentación desconectada y verifica nuevamente polaridad, fusible, COM/NO
   y el diodo antes de energizar. Mantén la válvula sin manguera para la primera
   prueba eléctrica; confirma solo el clic mecánico.
10. Solo después conecta el agua y prueba el flujo. Ten la fuente a mano para
    desconectarla y detén la prueba si la válvula no abre, el relé se calienta
    o el fusible actúa.
11. Desconecta temporalmente el backend o bloquea su acceso durante tres
   heartbeats. El nodo debe imprimir `FAILSAFE local activo` y desactivar el relé.
12. Vuelve a conectar el backend. El nodo debe reportar el failsafe y reiniciarse;
   después debe volver a mostrar `HEARTBEAT -> 200`.

### Comandos de prueba por Serial

- `o`: abre manualmente y cancela el temporizador de prueba.
- `c`: cierra la válvula y cancela el temporizador de prueba.
- `p`: muestra estado de válvula, prueba Serial y failsafe.
- `s`: abre y fuerza el cierre automático a los 10 segundos.

## Wokwi

El archivo `diagram.json` ya conecta el potenciómetro al GPIO 34 y el DS18B20
al GPIO 4 con su resistencia de 4.7 kOhm. Para que el heartbeat sea exitoso,
configura `secrets.h` con un backend accesible desde Internet (por ejemplo, un
endpoint HTTPS temporal). El relé no está modelado en el diagrama actual; valida
su salida observando GPIO 26 o agrega un módulo de relé de Wokwi antes de probar
la carga.
