---
title: Installing on Linux
order: 10
draft: false
contributors:
  - pli888
---

# Install Gibbon on Linux

This page provides download links and step-by-step instructions for installing Gibbon on an Ubuntu (26.04) distribution of Linux.

::: warning

This installation method is intended only for local testing and evaluation.

- The default database credentials are insecure.
- Do **not** use this setup for live school environments.
- For real deployments, configure secure credentials and use a production‑grade server stack.
:::

## Which method should I use to install Gibbon?

Choose Manual to install a stable Gibbon release. You will be required to install the Apache web server, MySQL database system and the PHP runtime interpreter and extensions as well as creating a database and completing the Gibbon installer.

Open source contributors and IT users with knowledge of containerization should choose Docker for installing Gibbon. [Docker Engine](https://docs.docker.com/engine/install/) will need to be installed before the Gibbon application can be started.

::: tabs
::: tab Manual

## Prerequisites

### Install PHP, Apache, and MySQL

1. Open a terminal and run the following commands to install Apache and its PHP module:
``` bash
sudo apt-get update
sudo apt install -y apache2 libapache2-mod-php
```
2. Install MySQL:
``` bash
sudo apt install -y mysql-server
```
3. Install PHP and required PHP extensions:
``` bash
sudo apt install -y php \
    php-common \
    php-sqlite3 \
    php-mysql \
    php-gmp \
    php-curl \
    php-intl \
    php-mbstring \
    php-xmlrpc \
    php-gd \
    php-bcmath \
    php-xml \
    php-cli \
    php-zip
```
4. Install additional dependencies:
``` bash
sudo apt install -y unzip \
    git \
    composer
```
5. Go to http://localhost in your browser. You should see a page entitled **Apache2 Ubuntu Default Page** which confirms Apache is running.

### Create database

Set up a database for Gibbon using MySQL.

1. In your terminal, log in to MySQL as root:
``` bash
sudo mysql
```

2. Create a database for Gibbon:
``` sql
CREATE DATABASE gibbon;
```
3. Create a user for Gibbon:
``` sql
CREATE USER 'gibbon'@'localhost' IDENTIFIED BY 'gibbon';
```
4. Enable user to access gibbon database:
``` sql
GRANT ALL ON gibbon.* TO 'gibbon'@'localhost' WITH GRANT OPTION;
FLUSH PRIVILEGES;
EXIT;
```

### Create web directory

1. Create a folder for Gibbon files:
``` bash
sudo mkdir /var/www/html/gibbon
```

## Download Gibbon and install its PHP dependencies

1. Go to [Gibbon's download page](https://gibbonedu.org/download) and download the latest version of Gibbon into your `~Downloads` folder.
2. Unzip the contents of the downloaded file into `/var/www/html/gibbon`:
``` bash
sudo unzip ~/Downloads/GibbonEduCore-InstallBundle.zip -d /var/www/html/gibbon
```
3. Install composer dependencies:
``` bash
cd /var/www/html/gibbon
sudo composer install
```
::: info

Press **return** when asked to continue as root/super user for installing dependencies.
:::

## Configure Apache to access Gibbon

1. Allow files in Gibbon to be accessible by Apache:
``` bash
sudo chown -R www-data:www-data /var/www/html/gibbon/
sudo chmod -R 755 /var/www/html/gibbon/
sudo chmod -R 750 /var/www/html/gibbon/uploads/
```
2. Enable mod_rewrite on Apache:
``` bash
sudo a2enmod rewrite
```
3. Restart Apache:
``` bash
systemctl restart apache2
```

## Install Gibbon

1. Open http://localhost/gibbon.
2. The Gibbon installer will check system requirements. Click **Submit** button.
3. Enter your database settings:
* Database Server: **localhost**
* Database Name: **gibbon**
* Username: **gibbon**
* Password: **gibbon**

4. Set **Install demo data** to **Yes** then click **Submit**.
5. To finish installation:
* Enter surname, first name, email, username and password to create administrator account
* Leave System Settings with default values
* Provide an organisation name and initials
* In the Miscellaneous section, select country, currency and timezone
* Click **Submit** to continue.

## Verify Gibbon installation

1. Go to http://localhost/gibbon and log into Gibbon using admin account you created.

:::
::: tab Docker

## Prerequisites {#docker-prerequisites}

### Docker Engine installation

1. Update package index and install prerequisites:
```bash
sudo apt update
sudo apt install ca-certificates curl util-linux-extra acl
```

2. Add Docker's official GPG key:
```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
```

3. Add Docker's apt repository to Apt sources:
```bash
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
```

4. Install Docker Engine packages:
```bash
sudo apt update
sudo apt install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

5. To run Docker commands without typing sudo every time inside VM, add your user to the docker group and restart your session:
```bash
sudo usermod -aG docker $USER
newgrp docker
```

## Install Gibbon {#install-gibbon-docker}

1. In a terminal window, clone the [Gibbon Core repository](https://github.com/GibbonEdu/core) using git:
```bash
git clone https://github.com/GibbonEdu/core.git
```

2. Change directory into the Gibbon project. Execute the `up.sh` script to start the Gibbon application and database containers:
```bash
cd core
./up.sh
```

The first run may take several minutes while Docker builds the application container.

## Configure Apache container with write permissions on Gibbon repository files

The Apache web service running as a Docker container requires write permissions to a config.php file and upload directory in the Gibbon repo that resides on the host filesystem. However, there is a UID/GID mismatch between the Linux host user and the container's Apache user (www-data, usually UID 33) on bind-mounted directories which needs to be corrected.

1. Pass the Apache UID into a variable:
```bash
APACHE_UID=$(docker exec gibbon_app id -u www-data)
```

2. Grant Apache access to existing and future upload directories:
```bash
sudo setfacl -R -m "u:${APACHE_UID}:rwX" uploads
find uploads -type d -exec sudo setfacl -m "d:u:${APACHE_UID}:rwx" {} +
```

3. Create an empty installer configuration file:
```bash
(umask 077; set -o noclobber; : > config.php)
sudo setfacl -m "u:${APACHE_UID}:rw-" config.php
```

4. Verify access before running the web installer:
```bash
docker exec -u www-data gibbon_app sh -c \
  'test -w /var/www/html/uploads && test -w /var/www/html/config.php && echo writable'
```

::: info
If you go to http://localhost:8080 in a browser, you will see Gibbon's installer page.
:::

## Import example data into database {#import-example-data}

1. Execute `setup_devdb.sh` to install example data into the Gibbon database in MySQL:
```bash
./setup_devdb.sh
```

2. Try logging into Gibbon on http://localhost:8080 with the username `admin` and password `Foobar888`.

:::
:::
## Where to go next

* Explore the [Gibbon home page](/tutorials/using-gibbon/general/the-home-page).
* Access information within a Gibbon system using the [Fast Finder](/tutorials/using-gibbon/general/fast-finder).


