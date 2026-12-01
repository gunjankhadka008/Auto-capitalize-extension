(() => {
  const GROUPS = [
    // Pronoun + acronyms
    "I|USA|UK|UAE|UN|EU|NASA|AI|API|URL|PDF|HTML|CSS|SQL|CPU|GPU|USB|FAQ|CEO|TV|PC|UI|UX|AWS|CGPA|VTU|MIT",

    // Countries & regions
    `Afghanistan|Albania|Algeria|Andorra|Angola|Argentina|Armenia|Australia|Austria|Azerbaijan|Bahamas|Bahrain|Bangladesh|Barbados|Belarus|Belgium|Belize|Benin|Bhutan|Bolivia|Bosnia|Botswana|Brazil|Brunei|Bulgaria|Burkina Faso|Burundi|Cambodia|Cameroon|Canada|Chile|China|Colombia|Comoros|Congo|Costa Rica|Croatia|Cuba|Cyprus|Czechia|Denmark|Djibouti|Dominica|Ecuador|Egypt|El Salvador|Eritrea|Estonia|Eswatini|Ethiopia|Fiji|Finland|France|Gabon|Gambia|Georgia|Germany|Ghana|Greece|Grenada|Guatemala|Guinea|Guyana|Haiti|Honduras|Hungary|Iceland|India|Indonesia|Iran|Iraq|Ireland|Israel|Italy|Jamaica|Japan|Jordan|Kazakhstan|Kenya|Kiribati|Kosovo|Kuwait|Kyrgyzstan|Laos|Latvia|Lebanon|Lesotho|Liberia|Libya|Liechtenstein|Lithuania|Luxembourg|Madagascar|Malawi|Malaysia|Maldives|Mali|Malta|Mauritania|Mauritius|Mexico|Micronesia|Moldova|Monaco|Mongolia|Montenegro|Morocco|Mozambique|Myanmar|Namibia|Nauru|Nepal|Netherlands|New Zealand|Nicaragua|Niger|Nigeria|North Korea|North Macedonia|Norway|Oman|Pakistan|Palau|Palestine|Panama|Papua New Guinea|Paraguay|Peru|Philippines|Poland|Portugal|Qatar|Romania|Russia|Rwanda|Samoa|San Marino|Saudi Arabia|Senegal|Serbia|Seychelles|Sierra Leone|Singapore|Slovakia|Slovenia|Somalia|South Africa|South Korea|South Sudan|Spain|Sri Lanka|Sudan|Suriname|Sweden|Switzerland|Syria|Taiwan|Tajikistan|Tanzania|Thailand|Togo|Tonga|Trinidad|Tunisia|Turkmenistan|Tuvalu|Uganda|Ukraine|Uruguay|Uzbekistan|Vanuatu|Vatican|Venezuela|Vietnam|Yemen|Zambia|Zimbabwe|United States|United States of America|United Kingdom|United Arab Emirates|Hong Kong|America|Europe|Asia|Africa|Antarctica|Himalayas|Everest|Mount Everest|South Asia|Middle East`,

    // Nepal
    "Kathmandu|Pokhara|Lalitpur|Bhaktapur|Biratnagar|Birgunj|Butwal|Bharatpur|Janakpur|Nepalgunj|Dharan|Hetauda|Itahari|Dhangadhi|Lumbini|Chitwan|Mustang|Gorkha|Patan|Thamel|Bagmati|Gandaki|Koshi|Madhesh|Karnali|Sudurpashchim|Kirtipur|Baneshwor|Lazimpat|Boudha|Swayambhu|Tribhuvan University|Kathmandu University|Pokhara University",

    // India & South Asia
    "Delhi|New Delhi|Mumbai|Bangalore|Bengaluru|Kolkata|Chennai|Hyderabad|Pune|Ahmedabad|Jaipur|Lucknow|Mysore|Mysuru|Karnataka|Kerala|Goa|Gujarat|Punjab|Maharashtra|Bihar|Assam|Sikkim|Darjeeling|Siliguri|Varanasi|Patna|Dhaka|Karachi|Lahore|Islamabad|Colombo|Thimphu|Kabul|Cambridge|Oxford|Harvard|Stanford",

    // World cities & states
    "London|Paris|Berlin|Madrid|Rome|Tokyo|Beijing|Shanghai|Seoul|Bangkok|Dubai|Doha|Istanbul|Moscow|Cairo|Sydney|Melbourne|Toronto|Vancouver|New York|Los Angeles|San Francisco|Chicago|Boston|Seattle|Texas|California|Florida|Washington|New Jersey|Amsterdam|Vienna|Zurich|Geneva|Munich|Oslo|Stockholm|Helsinki|Copenhagen|Dublin|Lisbon|Barcelona|Brussels|Prague|Warsaw|Budapest|Athens|Kuala Lumpur|Jakarta|Manila|Hanoi|Ho Chi Minh City|Riyadh|Tehran|Baghdad|Jerusalem|Nairobi|Lagos|Johannesburg|Cape Town|Buenos Aires|Mexico City|Silicon Valley",

    // Languages, nationalities, communities
    "Nepali|Nepalese|Indian|American|British|English|Chinese|Japanese|Korean|French|German|Spanish|Italian|Russian|Portuguese|Arabic|Hindi|Urdu|Bengali|Tamil|Telugu|Kannada|Marathi|Gujarati|Punjabi|Maithili|Newari|Tibetan|Sherpa|Gurung|Tamang|Magar|Tharu|Pakistani|Bangladeshi|Canadian|Australian|European|African|Asian|Mexican|Brazilian|Dutch|Swedish|Greek|Turkish|Thai|Vietnamese|Filipino|Israeli|Iranian|Egyptian|Kenyan|Nigerian",

    // Religion & festivals
    "Hindu|Hinduism|Buddhism|Buddhist|Islam|Muslim|Christian|Christianity|Sikh|Dashain|Tihar|Diwali|Holi|Christmas|Easter|Ramadan|Eid|Teej|Chhath",

    // Days & months (ambiguous ones like may/march/august are intentionally left out)
    "Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|April|June|July|September|October|November|December",

    // Brands & tech
    "Google|YouTube|Facebook|Instagram|WhatsApp|Messenger|LinkedIn|GitHub|GitLab|Twitter|Snapchat|TikTok|Telegram|Gmail|Microsoft|Wikipedia|Netflix|Spotify|Reddit|Pinterest|Photoshop|ChatGPT|OpenAI|Anthropic|Claude|Gemini|Android|iPhone|iPad|MacBook|macOS|iOS|Linux|Ubuntu|JavaScript|TypeScript|Python|MongoDB|MySQL|PostgreSQL|Docker|Kubernetes|eSewa|Khalti|Fonepay|Daraz|Pathao|Foodmandu|Ncell|Nepal Telecom",

    // First names & surnames (extend freely)
    "John|James|Michael|David|Robert|William|Richard|Joseph|Thomas|Charles|Daniel|Matthew|Anthony|Andrew|Joshua|Christopher|Steven|Kevin|Brian|George|Edward|Peter|Paul|Jason|Ryan|Eric|Jacob|Samuel|Benjamin|Nathan|Adam|Henry|Alexander|Sam|Tom|Tim|Ben|Dan|Mary|Patricia|Jennifer|Linda|Elizabeth|Barbara|Susan|Jessica|Sarah|Karen|Nancy|Lisa|Emma|Olivia|Sophia|Emily|Hannah|Laura|Amy|Anna|Maria|Michelle|Rachel|Rebecca|Nicole|Megan|Alice|Julia",
    "Gunjan|Khadka|Hari|Krishna|Gopal|Bishal|Sujan|Suman|Rajesh|Sanjay|Anil|Sunil|Binod|Bikash|Prakash|Sagar|Sabin|Aayush|Anish|Nabin|Roshan|Ramesh|Suresh|Dipesh|Pratik|Sandeep|Rohit|Rahul|Amit|Priya|Pooja|Sita|Gita|Rita|Anita|Sunita|Sabina|Sarita|Kabita|Sapana|Srijana|Aarati|Sushil|Deepak|Manish|Nirajan|Bibek|Sujata|Sharma|Thapa|Shrestha|Adhikari|Karki|Poudel|Bhandari|Basnet|Koirala|Regmi|Bista|Dahal|Pandey|Joshi|Singh|Kumar|Gupta|Patel|Khan",
  ];

  const map = new Map();
  for (const group of GROUPS) {
    for (const raw of group.split("|")) {
      const word = raw.trim();
      if (word) map.set(word.toLowerCase(), word);
    }
  }
  globalThis.AUTOCAP_DICT = map;
})();