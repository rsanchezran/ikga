# Despliegue automático a producción (GitHub Actions → ECR → SSM)

Mismo esquema que `sagitario` (mismo servidor EC2 `i-00a6f9aa7e7d112fc`, región us-east-2,
cuenta 377644133405). No usa SSH ni abre el puerto 22.

## Flujo

1. Push a `main` → corre `ci.yml` (lint + tests).
2. Cuando CI termina y su job `pytest` pasó, arranca solo `.github/workflows/deploy.yml`.
   También se puede lanzar a mano: Actions → **Desplegar a producción** → Run workflow (rama `main`).
3. El workflow:
   - entra a AWS con OIDC (sin llaves guardadas);
   - construye la imagen de Django y la sube a ECR `ikga-django:<sha>`;
   - pide al servidor, por SSM (documento `ikga-desplegar`), correr
     `/usr/local/sbin/desplegar-ikga.sh <imagen>`.
4. El script del servidor (`compose/production/despliegue/desplegar-ikga.sh`):
   descarga la imagen → guarda la actual como `ikga_production_django:anterior` → `migrate` →
   reinicia solo `django` → revisa `https://gojukaigto.urlife.fit/`; si falla, regresa a la imagen anterior.

Solo se despliega **django**. `postgres`, `traefik`, `nginx`, `redis` y los archivos de compose son
manuales. Si cambian: `cd ~/ikga && git pull && docker compose -f docker-compose.production.yml build <servicio> && ... up -d`.

Las migraciones no se revierten al regresar a la imagen anterior: deben ser compatibles con la
versión anterior (agregar antes de quitar).

## Recursos de AWS

Ya existen por sagitario y se reutilizan sin cambios:
- Proveedor OIDC `token.actions.githubusercontent.com`.
- Rol del servidor `urlife-respaldo-ec2` con `AmazonSSMManagedInstanceCore` y
  `AmazonEC2ContainerRegistryReadOnly` (sirve para cualquier repo ECR de la cuenta).
- Agente SSM en la instancia.

Nuevos para ikga:

### 1. Repositorio ECR `ikga-django`
- Tag immutability: **Immutable**. Scan on push: activado. Cifrado AES-256.
- Lifecycle policy: conservar las últimas 10 imágenes.

### 2. Documento SSM `ikga-desplegar` (Systems Manager → Documents → Create document → Command)

```json
{
  "schemaVersion": "2.2",
  "description": "Despliega ikga-django desde ECR",
  "parameters": {
    "imagen": {
      "type": "String",
      "description": "Imagen ECR con sha de commit",
      "allowedPattern": "^377644133405\\.dkr\\.ecr\\.us-east-2\\.amazonaws\\.com/ikga-django:[0-9a-f]{40}$"
    }
  },
  "mainSteps": [
    {
      "action": "aws:runShellScript",
      "name": "desplegar",
      "inputs": {
        "timeoutSeconds": "900",
        "runCommand": ["/usr/local/sbin/desplegar-ikga.sh '{{ imagen }}'"]
      }
    }
  ]
}
```

### 3. Rol `github-deploy-ikga`

Rol separado del de sagitario: así este repo no puede desplegar sagitario y viceversa.

Confianza (solo la rama `main` de este repo). El repo usa *subject inmutable* de OIDC (repos nuevos):
el `sub` lleva los IDs numéricos de dueño y repo, no `repo:rsanchezran/ikga`. Se consulta con
`gh api repos/rsanchezran/ikga/actions/oidc/customization/sub`.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Federated": "arn:aws:iam::377644133405:oidc-provider/token.actions.githubusercontent.com" },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:rsanchezran@63682709/ikga@1501277662:ref:refs/heads/main"
        }
      }
    }
  ]
}
```

Permisos (política en línea `github-deploy-ikga`):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Sid": "EcrLogin", "Effect": "Allow", "Action": "ecr:GetAuthorizationToken", "Resource": "*" },
    {
      "Sid": "EcrPush",
      "Effect": "Allow",
      "Action": [
        "ecr:BatchCheckLayerAvailability", "ecr:InitiateLayerUpload", "ecr:UploadLayerPart",
        "ecr:CompleteLayerUpload", "ecr:PutImage", "ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer"
      ],
      "Resource": "arn:aws:ecr:us-east-2:377644133405:repository/ikga-django"
    },
    {
      "Sid": "SsmSoloDesplegar",
      "Effect": "Allow",
      "Action": "ssm:SendCommand",
      "Resource": [
        "arn:aws:ssm:us-east-2:377644133405:document/ikga-desplegar",
        "arn:aws:ec2:us-east-2:377644133405:instance/i-00a6f9aa7e7d112fc"
      ]
    },
    { "Sid": "SsmLeerResultado", "Effect": "Allow", "Action": "ssm:GetCommandInvocation", "Resource": "*" }
  ]
}
```

### 4. GitHub
- Settings → Secrets and variables → Actions → **Variables** → `AWS_DEPLOY_ROLE_ARN` =
  `arn:aws:iam::377644133405:role/github-deploy-ikga` (no es secreto).

## Instalar o actualizar el script en el servidor

```bash
cd ~/ikga && git pull
sudo install -m 750 -o root -g root compose/production/despliegue/desplegar-ikga.sh /usr/local/sbin/desplegar-ikga.sh
```

## Regresar a mano

```bash
sudo docker tag ikga_production_django:anterior ikga_production_django:latest
cd ~/ikga && sudo docker compose -f docker-compose.production.yml up -d --no-build --no-deps django
```
