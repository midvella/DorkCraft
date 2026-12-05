'use strict';

const DorkScopeCatalog = {
  categories: [
    {
      id: 'dosyalar',
      label: 'Açık dosyalar',
      target: 'domain',
      templates: [
        ['PDF belgeleri', 'site:{target} filetype:pdf'],
        ['Word belgeleri', 'site:{target} (filetype:doc OR filetype:docx)'],
        ['Excel tabloları', 'site:{target} (filetype:xls OR filetype:xlsx OR filetype:csv)'],
        ['Sunumlar', 'site:{target} (filetype:ppt OR filetype:pptx)'],
        ['Metin dosyaları', 'site:{target} filetype:txt'],
        ['XML / JSON verileri', 'site:{target} (filetype:xml OR filetype:json)'],
        ['Arşivler', 'site:{target} (filetype:zip OR filetype:rar OR filetype:7z OR filetype:tar)'],
      ],
    },
    {
      id: 'api',
      label: 'API ve geliştirici belgeleri',
      target: 'domain',
      templates: [
        ['API belgeleri', 'site:{target} ("API documentation" OR "API reference")'],
        ['Geliştirici kılavuzları', 'site:{target} ("developer guide" OR "geliştirici kılavuzu")'],
        ['Sürüm notları', 'site:{target} ("release notes" OR "sürüm notları")'],
      ],
    },
    {
      id: 'kod',
      label: 'Açık kaynak projeler',
      target: 'term',
      templates: [
        ['GitHub projeleri', 'site:github.com "{target}"'],
        ['GitLab projeleri', 'site:gitlab.com "{target}"'],
        ['Paketler ve eklentiler', '(site:npmjs.com OR site:pypi.org) "{target}"'],
      ],
    },
    {
      id: 'osint',
      label: 'Marka ve ürün',
      target: 'term',
      templates: [
        ['Haber ve basın duyuruları', '"{target}" ("basın bülteni" OR "press release")'],
        ['Ürün kılavuzları', '"{target}" ("user guide" OR "kullanım kılavuzu")'],
        ['Yıllık raporlar', '"{target}" ("annual report" OR "yıllık rapor") filetype:pdf'],
      ],
    },
    {
      id: 'akademik',
      label: 'Akademik ve kaynak',
      target: 'term',
      templates: [
        ['Akademik makaleler', 'site:scholar.google.com "{target}"'],
        ['Açık erişim ön baskılar', 'site:arxiv.org "{target}"'],
        ['Türkiye’de yayımlanan makaleler', 'site:dergipark.org.tr "{target}"'],
      ],
    },
    {
      id: 'iletisim',
      label: 'İletişim sayfaları',
      target: 'domain',
      templates: [
        ['Kurumsal iletişim', 'site:{target} (intitle:iletişim OR intitle:contact)'],
        ['Destek sayfaları', 'site:{target} (intitle:destek OR intitle:support)'],
        ['Basın iletişimi', 'site:{target} ("basın iletişim" OR "media contact")'],
      ],
    },
    {
      id: 'arsiv',
      label: 'Arşiv ve eski içerik',
      target: 'domain',
      templates: [
        ['Arşiv sayfaları', 'site:{target} (intitle:arşiv OR intitle:archive)'],
        ['Geçmiş duyurular', 'site:{target} ("geçmiş duyurular" OR "past announcements")'],
      ],
    },
  ],
  filetypes: [
    'pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'ppt', 'pptx', 'txt',
    'xml', 'json', 'yml', 'zip', 'rar', '7z', 'tar', 'html', 'md',
    'js', 'py',
  ],
};
