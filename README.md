# Automasoluct - Notificações Bling OS

Extensão para Google Chrome que automatiza o envio de mensagens via WhatsApp quando o status de uma Ordem de Serviço é alterado no Bling ERP, sem depender de nenhum endpoint da API oficial do Bling para Ordens de Serviço (que não existe na v3).

---

## O problema que resolve

O Bling ERP possui um módulo de Ordens de Serviço robusto, mas a API v3 do Bling **não expõe endpoints para Ordens de Serviço**. Isso impossibilita qualquer integração via webhook nativo ou polling.

Esta extensão resolve esse problema de forma elegante: ela roda diretamente no navegador, intercepta as ações do usuário na página de OS do Bling e dispara automaticamente um webhook para o N8n quando o status de uma OS é alterado para **"Em andamento"** ou **"Serviço concluído"**.

---

## Como funciona

1. O funcionário acessa a listagem de Ordens de Serviço no Bling
2. Clica nos três pontinhos de uma OS
3. Seleciona o novo status ("Em andamento" ou "Serviço concluído")
4. Confirma no modal clicando em **Ok**
5. A extensão captura automaticamente o ID da OS, o telefone do cliente e o link da OS
6. Dispara um webhook para o N8n com todos os dados
7. O N8n envia a mensagem via WhatsApp para o cliente automaticamente

Tudo isso acontece de forma invisível para o usuário. Nenhum clique extra é necessário além do fluxo normal de trabalho.

---

## Tecnologias utilizadas

- **Google Chrome Extension** (Manifest V3)
- **N8n** para orquestração do fluxo
- **Evolution API** para envio das mensagens via WhatsApp
- **Bling ERP** como sistema de origem das Ordens de Serviço

---

## Estrutura do projeto

```
extensao-bling-2.0/
├── manifest.json        # Configuração da extensão Chrome
├── content.js           # Script principal: monitora ações e dispara webhook
├── injected.js          # Script injetado no contexto da página para interceptar XHR
├── config.js            # Suas configurações (NÃO suba para o GitHub)
├── config.example.js    # Modelo de configuração para novos usuários
├── .gitignore           # Ignora o config.js no Git
└── README.md            # Este arquivo
```

---

## Instalação

### Pré-requisitos

- Google Chrome instalado
- N8n rodando com o workflow configurado
- Evolution API configurada com uma instância conectada ao WhatsApp

### Passo 1: Configurar o arquivo de configuração

Copie o arquivo `config.example.js` para `config.js`:

```bash
cp config.example.js config.js
```

Edite o `config.js` e preencha com a URL do seu webhook no N8n:

```javascript
const CONFIG = {
  WEBHOOK_URL: 'https://seu-n8n.com/webhook/seu-path'
};
```

### Passo 2: Instalar a extensão no Chrome

1. Abra o Chrome e acesse `chrome://extensions`
2. Ative o **Modo do desenvolvedor** no canto superior direito
3. Clique em **Carregar sem compactação**
4. Selecione a pasta `extensao-bling-2.0`
5. A extensão aparecerá na lista como **"Automasoluct - Notificações Bling OS"**

### Passo 3: Configurar o N8n

O workflow no N8n deve conter os seguintes nodes:

1. **Receber OS Bling** (Webhook) — recebe o payload da extensão
2. **Verificar Status OS** (IF) — divide o fluxo por status
3. **Enviar WhatsApp Em Andamento** (Evolution API) — envia mensagem com link da OS
4. **Enviar WhatsApp Concluído** (Evolution API) — envia mensagem de conclusão

O payload recebido pelo webhook tem o seguinte formato:

```json
{
  "idOS": "26173780321",
  "status": "Em andamento",
  "linkOS": "https://www.bling.com.br/doc.view.php?id=...",
  "telefone": "(11) 96863-3874",
  "mensagem": "Olá! Segue a sua Ordem de Serviço no link abaixo:...",
  "timestamp": "2026-06-26T15:53:02.880Z"
}
```

### Passo 4: Configurar o número do destinatário na Evolution API

No node de envio do WhatsApp, use a seguinte expressão para formatar o número:

```
{{ '55' + $json.body.telefone.replace(/\D/g, '') }}
```

Isso converte `(11) 96863-3874` para `5511968633874`, formato aceito pela Evolution API.

---

## Como usar no dia a dia

1. Acesse a listagem de Ordens de Serviço no Bling
2. Clique nos **três pontinhos** da OS desejada
3. Clique no status desejado (**"Em andamento"** ou **"Serviço concluído"**)
4. Confirme clicando em **Ok** no modal
5. A mensagem será enviada automaticamente para o cliente via WhatsApp

---

## Mensagens enviadas

**Quando o status muda para "Em andamento":**
```
Olá! Segue a sua Ordem de Serviço no link abaixo:
https://www.bling.com.br/doc.view.php?id=...
*APRONTANDO A ORDEM DE SERVIÇO AVISAMOS VIA WHATSAPP*
A Sapataria Chrispim Vieira Agradece! (Rua dos Holandeses, 06, Nova Suiça, Valinhos/SP - de 2ª a 6º das 8 às 18. Sábado das 8 às 12)
```

**Quando o status muda para "Serviço concluído":**
```
Olá! Sua Ordem de Serviço está pronta para retirada. A Sapataria Chrispim Vieira Agradece! (Rua dos Holandeses, 06, Nova Suiça, Valinhos/SP - de 2ª a 6º das 8 às 18. Sábado das 8 às 12)
```

As mensagens podem ser personalizadas diretamente no arquivo `content.js`.

---

## Limitações conhecidas

- A extensão funciona apenas no Google Chrome (e navegadores baseados em Chromium)
- Requer que o usuário esteja logado no Bling no navegador onde a extensão está instalada
- O envio de mensagens utiliza a Evolution API em modo não oficial (via QR Code/Baileys). O uso da API Oficial do WhatsApp Business (Meta) é possível com ajustes na configuração da Evolution API, sem necessidade de alterar a extensão
- Em caso de bloqueio do número pelo WhatsApp, a migração para a API Oficial resolve o problema sem impacto na extensão

---

## Adaptando para outros clientes

Para usar esta extensão em outro negócio, basta editar as seguintes partes do `content.js`:

1. As constantes `MENSAGEM_EM_ANDAMENTO` e `MENSAGEM_SERVICO_CONCLUIDO` com os textos personalizados
2. A URL do webhook no `config.js`

---

## Autor

Desenvolvido por **Cleiton Pinheiro Carvalho**  
[Automasoluct](https://automasoluct.com.br)

---

## Licença

MIT License — livre para uso, modificação e distribuição.
