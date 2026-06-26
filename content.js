// Automasoluct - Notificações Bling OS
// Monitora mudança de status de OS no Bling e dispara webhook no N8n

const WEBHOOK_URL = CONFIG.WEBHOOK_URL;

const MENSAGEM_EM_ANDAMENTO = `Olá! Segue a sua Ordem de Serviço no link abaixo:
{LINK_OS}
*APRONTANDO A ORDEM DE SERVIÇO AVISAMOS VIA WHATSAPP*
A Sapataria Chrispim Vieira Agradece! (Rua dos Holandeses, 06, Nova Suiça, Valinhos/SP - de 2ª a 6º das 8 às 18. Sábado das 8 às 12)`;

const MENSAGEM_SERVICO_CONCLUIDO = `Olá! Sua Ordem de Serviço está pronta para retirada. A Sapataria Chrispim Vieira Agradece! (Rua dos Holandeses, 06, Nova Suiça, Valinhos/SP - de 2ª a 6º das 8 às 18. Sábado das 8 às 12)`;

const STATUSES_MONITORADOS = ['Em andamento', 'Serviço concluído'];

let idOSCapturado = '';
let statusCapturado = '';
let idContatoCapturado = '';

// Captura idContato quando o usuário clica nos três pontinhos
document.addEventListener('click', (e) => {
  const botao = e.target.closest('.dropdown-toggle');
  if (!botao) return;

  const linha = botao.closest('tr');
  if (!linha) return;

  const idContato = linha.getAttribute('idcontato');
  if (idContato) {
    idContatoCapturado = idContato;
    console.log(`[Automasoluct] idContato capturado: ${idContato}`);
  }
});

async function buscarLinkETelefone(idOS, idContato) {
  try {
    const formData = new FormData();
    formData.append('xajax', 'enviarDocumentoWhatsapp');
    formData.append('xajaxr', Date.now().toString());
    formData.append('xajaxargs[]', idOS);
    formData.append('xajaxargs[]', idContato);
    formData.append('xajaxargs[]', 'ordem_servico');

    const resp = await fetch('/services/ordem.servicos.server.php?f=enviarDocumentoWhatsapp', {
      method: 'POST',
      credentials: 'include',
      body: formData
    });

    const json = await resp.json();
    return { linkOS: json?.url || '', telefone: json?.celular || '' };
  } catch (e) {
    console.warn('[Automasoluct] Erro ao buscar link/telefone:', e);
    return { linkOS: '', telefone: '' };
  }
}

async function buscarTelefone(idContato) {
  try {
    const formData = new FormData();
    formData.append('xajax', 'buscarDadosWhatsApp');
    formData.append('xajaxr', Date.now().toString());
    formData.append('xajaxargs[]', idContato);

    const resp = await fetch('/services/ordem.servicos.server.php?f=buscarDadosWhatsApp', {
      method: 'POST',
      credentials: 'include',
      body: formData
    });

    const json = await resp.json();
    return json?.celular || '';
  } catch (e) {
    return '';
  }
}

async function dispararWebhook(idOS, status, linkOS, telefone) {
  const mensagem = status === 'Em andamento'
    ? MENSAGEM_EM_ANDAMENTO.replace('{LINK_OS}', linkOS)
    : MENSAGEM_SERVICO_CONCLUIDO;

  const payload = { idOS, status, linkOS, telefone, mensagem, timestamp: new Date().toISOString() };

  try {
    await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    console.log('[Automasoluct] Webhook disparado:', payload);
  } catch (e) {
    console.error('[Automasoluct] Erro ao disparar webhook:', e);
  }
}

const observer = new MutationObserver(() => {
  const paragrafo = document.querySelector('#p_alterando_situacao');
  const idPopup = document.querySelector('#idOrigemPopup');

  if (paragrafo && idPopup && idPopup.value) {
    const texto = paragrafo.textContent.trim();
    for (const status of STATUSES_MONITORADOS) {
      if (texto.includes(status)) {
        idOSCapturado = idPopup.value;
        statusCapturado = status;
        console.log(`[Automasoluct] Modal detectado: OS ${idOSCapturado} | Status: ${statusCapturado}`);
        break;
      }
    }
  }

  const botaoOk = Array.from(document.querySelectorAll('button')).find(
    b => b.textContent.trim() === 'Ok' && b.className.includes('Button--primary')
  );

  if (!botaoOk || botaoOk.dataset.automasoluct) return;
  botaoOk.dataset.automasoluct = 'true';

  botaoOk.addEventListener('click', async () => {
    if (!idOSCapturado || !statusCapturado) {
      console.warn('[Automasoluct] Dados não capturados');
      return;
    }

    console.log(`[Automasoluct] Clique Ok: OS ${idOSCapturado} | Status: ${statusCapturado} | Contato: ${idContatoCapturado}`);

    let linkOS = '';
    let telefone = '';

    if (idContatoCapturado) {
      if (statusCapturado === 'Em andamento') {
        const dados = await buscarLinkETelefone(idOSCapturado, idContatoCapturado);
        linkOS = dados.linkOS;
        telefone = dados.telefone;
      } else {
        telefone = await buscarTelefone(idContatoCapturado);
      }
    } else {
      console.warn('[Automasoluct] idContato não disponível');
    }

    console.log('[Automasoluct] Link:', linkOS || 'n/a', '| Telefone:', telefone || 'não encontrado');
    await dispararWebhook(idOSCapturado, statusCapturado, linkOS, telefone);

    idOSCapturado = '';
    statusCapturado = '';
    idContatoCapturado = '';
  });
});

observer.observe(document.body, { childList: true, subtree: true });
console.log('[Automasoluct] Extensão ativa na página de OS do Bling');
