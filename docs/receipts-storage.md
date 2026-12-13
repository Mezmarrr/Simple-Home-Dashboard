# Where receipts and photos are stored

Receipt scans and item photos are uploaded to Home Assistant's media folder under `house_inventory/`, using Home Assistant's own upload endpoint. That means:

- Only **images** are accepted (no PDFs). Keep PDF manuals online and paste the link in the item's **Manual link** field.
- The upload needs an **administrator** account.
- The media folder must be **persistent**.

## Check the media folder survives restarts

- **Home Assistant OS:** `/media` is persistent already.
- **Docker:** `/media` inside the container is only kept if you mount a folder onto it, for example `-v /srv/ha-media:/media`. Without that mount, receipts are lost when the container is recreated.

## Optional: keep receipts on a network share

If you would rather keep receipts on a NAS or another PC, mount the share on the Home Assistant host and map it to `/media`.

1. **Create a dedicated user** on the file server with write access to one share only (for example a share called `receipts`).
2. **On the Home Assistant host (Linux)**:

   ```bash
   sudo apt install cifs-utils
   sudo mkdir -p /mnt/receipts
   sudo bash -c 'read -rsp "Share password: " p; echo; printf "username=SHAREUSER\npassword=%s\n" "$p" > /root/.smbcreds'
   sudo chmod 600 /root/.smbcreds
   echo '//<file-server-ip>/<share-name> /mnt/receipts cifs credentials=/root/.smbcreds,uid=0,gid=0,file_mode=0664,dir_mode=0775,vers=3.0,_netdev,nofail,x-systemd.automount 0 0' | sudo tee -a /etc/fstab
   sudo systemctl daemon-reload && sudo mount -a
   sudo touch /mnt/receipts/test && ls /mnt/receipts && sudo rm /mnt/receipts/test
   ```

   For a Windows file server add `domain=<COMPUTERNAME>` to the credentials file. The `x-systemd.automount` option mounts on first use, so the host still boots if the file server is off.
3. **Map it into the container as `/media`** (add `-v /mnt/receipts:/media:rslave` to `docker run`, or `- /mnt/receipts:/media` under `volumes:` in Compose) and recreate the container. Your Home Assistant settings are untouched.

While the file server is off, uploads fail and thumbnails do not load. Item details stay safe in Home Assistant.
