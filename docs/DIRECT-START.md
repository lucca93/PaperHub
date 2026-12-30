# Direct start from the reMarkable interface

As of 29.12.2026, firmware 3.30.0.121. The question examined was whether there should be another way to start besides SSH and the five-finger gesture. **Nothing was installed and nothing was changed in the operating system.** The information about third-party projects comes from their websites and has not been tried on the device.

## Result

The five-finger gesture remains the way to start without a PC. An entry via AppLoad is technically feasible but requires XOVI, for which there is no evidence on the Paper Pro with firmware 3.30. It is only worthwhile once XOVI confirms this firmware and you explicitly agree to the installation.

| Option | Benefit | Intervention | Verdict |
| --- | --- | --- | --- |
| A: entry in AppLoad (XOVI) | visible icon in reMarkable | third-party extension, loads itself into Xochitl | postponed |
| B: a different gesture | at most more convenient | none | rejected |
| C: key sequence on the Type Folio | fast, if available | none, only with a keyboard | open, not built |

## A: Entry in AppLoad

- AppLoad starts your own programs. An entry is a folder `/home/root/xovi/exthome/appload/<Name>/` with `external.manifest.json` (`name`, `application`) and `icon.png`.
- AppLoad starts the program as a child process of Xochitl. PaperHub stops Xochitl, and under the systemd default such a child would be terminated along with it. The entry should therefore only trigger the start in a service of its own, exactly as the gesture already does:

```sh
#!/bin/sh
# Untested draft. Not part of the package.
exec systemd-run --quiet --collect --unit=paperhub-start.service -E PH_JA=1 -E PH_GESTE=1 \
    /bin/sh /home/root/paperhub/games-platform/ph start kabellos
```

This way the same checks, the same monitoring and the same lock against double starts apply as with the gesture.

Reasons against installing it today:

1. For the Paper Pro with firmware 3.30, support is documented neither for XOVI nor for AppLoad. The last adaptation listed for AppLoad is for 3.29. Among the XOVI extensions there is a 3.30 adaptation only for the Paper Pro Move (framebuffer-spy, December 2026). After every firmware update the hashtab has to be rebuilt.
2. XOVI loads itself into Xochitl with `LD_PRELOAD` and creates an addition to the `xochitl.service` unit for this. Errors in it can put the interface into a crash loop. PaperHub's protection against the emergency reboot ([ARCHITECTURE.md](ARCHITECTURE.md)) copies exactly this service definition; the interaction is untested.
3. After a reboot XOVI is not active. Autostart requires a change to the root filesystem. That is ruled out.
4. Complete removal is not documented for XOVI.

If you want to try it later, your consent is needed first, and on the device: check the version, start XOVI by hand, create the entry, test starting and returning, go back with `xovi/stock` or a reboot, and to remove it delete the entry folder.

## B: A different gesture

- According to its manual, the reMarkable interface uses gestures with one, two and three fingers. Nothing is described there for four and five fingers.
- A long hold at two widely separated points was rejected: that is how you hold the tablet with both thumbs, so an accidental start would be likely.
- The existing gesture (five spread fingers, held still for 2.5 seconds, no pen in the last 5 seconds) stays. Its reliability has been improved: it is only armed when pen and touch are readable, time is measured precisely, and the reason for a failure is visible in `ph status`.
- AppLoad uses a tap with five fingers. If AppLoad is installed, check whether the two interfere with each other.

## C: Type Folio

No way is described for third-party programs to register their own keyboard shortcuts in Xochitl. A service could read the keyboard the same way it reads touch and react to a fixed sequence. These inputs would arrive in the open document at the same time. PaperHub therefore currently offers no start by keyboard shortcut.

## Experimental gesture after every boot

The source code under `device/autostart/` contains an experimental system service outside the standard installation. Installing it adds a timer and a service under `/usr/lib/systemd/system` and a link in `timers.target.wants`. The timer activates the gesture about 90 seconds after booting. The firmware must already have been approved for this by a device test. PaperHub only opens with the gesture. The test with a real reboot is still outstanding.

- Switch off: create an empty file `/home/root/paperhub/games-platform/settings/autostart-aus`.
- Remove: from the `device/autostart/` folder copied to the tablet, run `sh autostart.sh ausbauen`. Remove the system service before uninstalling PaperHub.
- The system service may be missing after a firmware update. Check the firmware with `ph test` before installing the service again.

## Removal

Apart from the entry in the section above, PaperHub creates nothing permanent for any way of starting. `ph bereit aus` or a reboot ends the gesture, `ph deinstallieren` removes the platform.

## Sources

- https://github.com/asivery/rm-appload
- https://github.com/asivery/rm-xovi-extensions
- https://github.com/asivery/xovi
- https://developer.remarkable.com/documentation/xochitl
- https://support.remarkable.com/articles/Knowledge/Navigating-on-your-reMarkable
- https://support.remarkable.com/articles/Knowledge/Using-Type-Folio
