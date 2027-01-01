// Alte Adresse von Kate’s Cakes: leitet weiter und nimmt Motiv und Sprungziel mit.
const neu = new URL('https://kates-cake.fschrx.ch/'), motiv = new URL(location.href).searchParams.get('motiv')
if (['kirsch', 'falter', 'teddy', 'dino', 'beeren', 'feuer', 'rosen', 'reise'].includes(motiv)) neu.searchParams.set('motiv', motiv)
if (['oben', 'kate', 'backstube', 'arbeiten', 'fragen', 'torte', 'ideen', 'pops', 'desserts'].includes(location.hash.slice(1))) neu.hash = location.hash
location.replace(neu.href)
