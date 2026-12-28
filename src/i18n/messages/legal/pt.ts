import type { LegalContent } from ".";

export const legal: LegalContent = {
  privacy: {
    title: "Política de privacidade",
    description: "O que o ProofQR coleta sobre titulares de conta e sobre quem lê um código, para quê, por quanto tempo e como exercer seus direitos.",
    intro:
      "O ProofQR cria códigos QR. Esta política explica o que coletamos, por quê, por quanto tempo guardamos, quem trata os dados por nós e como exercer seus direitos. Ela abrange dois grupos de pessoas: titulares de conta e quem lê um código criado com o ProofQR.",
    sections: [
      {
        id: "accounts",
        heading: "Se você tem uma conta",
        paragraphs: [
          "Guardamos seu e-mail, seu nome de exibição, sua senha (apenas como hash irreversível), o e-mail e o identificador da sua conta Google se você entrar com o Google, suas configurações de verificação em duas etapas e suas sessões.",
          "Guardamos o que você cria: seus códigos, para onde levam e para onde levaram antes, suas páginas hospedadas e os arquivos que você envia, seus designs, pastas e dados de campanha, e um registro das ações de segurança da sua conta.",
          "Usamos isso para operar o serviço, proteger sua conta e responder a você. Não vendemos esses dados nem os usamos para publicidade.",
        ],
      },
      {
        id: "scans",
        heading: "Se você lê um código",
        paragraphs: [
          "Quando um código dinâmico é lido, registramos a hora (ao minuto), o país e a cidade que nosso provedor de rede deduz da conexão, e o tipo de dispositivo, sistema operacional e navegador, lidos de um user agent encurtado.",
          "Nunca guardamos seu endereço IP, sua localização exata nem a página de onde você veio. Para contar leituras únicas, guardamos um hash com chave do seu endereço de rede; a chave muda todo dia e é apagada após dois dias, então depois disso o hash não pode ser ligado a você.",
          "Se você enviar um formulário em uma página hospedada (comentário ou avaliação), guardamos o que você escreve, com seu nome e e-mail se você decidir informá-los, para o dono do código e um hash com chave do seu endereço de rede por 30 dias, para limitar abusos.",
        ],
      },
      {
        id: "visits",
        heading: "Se você visita nosso site",
        paragraphs: [
          "Nossas páginas públicas (a página inicial, os preços, as políticas e similares) contam as visitas como totais diários anônimos por página. Só o endereço da página é enviado, sem a consulta; nenhum cookie é definido, nenhum endereço IP ou identificador de dispositivo é armazenado, e bots são ignorados. Se o seu navegador envia Do Not Track ou Global Privacy Control, nada é contado.",
        ],
      },
      {
        id: "retention",
        heading: "Por quanto tempo guardamos",
        paragraphs: [
          "As leituras individuais são apagadas após 13 meses; os totais diários e por cidade ficam enquanto o código existir.",
          "Os envios de formulários são apagados após 24 meses. As denúncias guardam o hash de rede de quem denunciou até 30 dias depois de resolvidas.",
          "Quando você exclui sua conta, suas sessões terminam na hora, seus códigos param de funcionar e seus dados pessoais são apagados após 30 dias.",
        ],
      },
      {
        id: "processors",
        heading: "Quem trata dados por nós",
        paragraphs: [
          "A Cloudflare transporta nosso tráfego, armazena os arquivos enviados, verifica formulários contra robôs (Turnstile) e protege nossas ferramentas de administração. Um provedor de e-mail envia nossos e-mails. O Google oferece o login com o Google e verifica destinos com o Safe Browsing. Quando os planos pagos chegarem, a Stripe processará os pagamentos; nunca vemos números de cartão completos.",
          "Nossos servidores e esses provedores podem armazenar e tratar dados fora do Vietnã. Escolhemos provedores que os protegem em nível comparável ao nosso.",
        ],
      },
      {
        id: "cookies",
        heading: "Cookies e armazenamento do navegador",
        paragraphs: [
          "Só usamos os cookies de que o site precisa para funcionar: um que mantém você conectado, outros de curta duração para a verificação em duas etapas e o login com o Google, e os que nosso provedor de segurança define para proteger formulários. Não há cookies de publicidade nem de rastreamento.",
          "Seu navegador também lembra que você viu nosso aviso de cookies, o e-mail com que entrou pela última vez se você quiser, e o trabalho em andamento enquanto cria um código. Isso fica no seu dispositivo.",
        ],
      },
      {
        id: "rights",
        heading: "Seus direitos",
        paragraphs: [
          "Você pode ver e corrigir seus dados na sua conta, excluir a conta a qualquer momento nas configurações e nos pedir uma cópia dos seus dados, uma correção, uma exclusão ou uma limitação do tratamento.",
          "Escreva para {email}. Você também pode reclamar à autoridade de proteção de dados de onde mora.",
        ],
      },
      {
        id: "changes",
        heading: "Alterações",
        paragraphs: [
          "A data no topo indica a versão em vigor. Quando uma alteração for importante, avisamos os titulares de conta antes que ela se aplique.",
        ],
      },
    ],
  },
  terms: {
    title: "Termos de serviço",
    description: "As regras para usar o ProofQR: para onde você pode apontar, o que podemos fazer diante de abusos e os limites da nossa responsabilidade.",
    intro:
      "Estes termos valem quando você usa o ProofQR, com ou sem conta. Ao criar uma conta ou continuar com o Google, você os aceita.",
    sections: [
      {
        id: "service",
        heading: "O serviço",
        paragraphs: [
          "O ProofQR cria códigos QR estáticos, que funcionam sem nós, e códigos dinâmicos e páginas hospedadas, que passam pelos nossos servidores para que você possa alterá-los depois de imprimir e ver suas leituras.",
        ],
      },
      {
        id: "account",
        heading: "Sua conta",
        paragraphs: [
          "Use um e-mail real e proteja seus dados de acesso. Você é responsável pelo que acontece na sua conta. Avise-nos imediatamente se achar que outra pessoa tem acesso a ela.",
        ],
      },
      {
        id: "use",
        heading: "O que você não pode fazer",
        paragraphs: [
          "Não use o ProofQR para nada ilegal, enganoso ou nocivo: nada de phishing, malware, golpes, páginas falsas de login ou de pagamento, conteúdo que viole direitos de terceiros ou que seja ilegal no Vietnã ou onde for exibido.",
          "Não tente quebrar, sobrecarregar ou contornar os limites e proteções do serviço.",
        ],
      },
      {
        id: "enforcement",
        heading: "O que podemos fazer",
        paragraphs: [
          "Verificamos os destinos com o Google Safe Browsing e qualquer pessoa pode denunciar um código. Podemos bloquear um código ou uma página, sem aviso, quando violarem estes termos ou colocarem pessoas em risco; um código bloqueado mostra um aviso no lugar do destino.",
          "Quando uma autoridade competente nos pede para remover conteúdo ilegal, agimos, normalmente em até 24 horas. Podemos encerrar contas que violem estes termos de forma repetida ou grave.",
        ],
      },
      {
        id: "content",
        heading: "Seu conteúdo",
        paragraphs: [
          "O que você envia e escreve continua seu. Você nos permite armazená-lo, mostrá-lo a quem lê seus códigos e tratá-lo no que for necessário para operar o serviço. Você confirma que tem o direito de usá-lo.",
        ],
      },
      {
        id: "warranty",
        heading: "Sem garantia, responsabilidade limitada",
        paragraphs: [
          "Trabalhamos para manter o ProofQR disponível e seus códigos funcionando, mas oferecemos o serviço como está, sem garantias. Confira cada código antes de imprimir.",
          "Na medida permitida por lei, não respondemos por perdas indiretas, lucros cessantes ou custos de impressão, e nossa responsabilidade total se limita ao que você nos pagou nos últimos doze meses.",
        ],
      },
      {
        id: "changes",
        heading: "Alterações e lei aplicável",
        paragraphs: [
          "Podemos alterar estes termos; quando uma alteração for importante, avisamos os titulares de conta antes que ela se aplique. Estes termos são regidos pela lei do Vietnã.",
        ],
      },
      {
        id: "trademark",
        heading: "Marca",
        paragraphs: ["QR Code é uma marca registrada da DENSO WAVE INCORPORATED."],
      },
    ],
  },
};
