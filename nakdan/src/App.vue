<template>
  <div id="app">
    <header>
      <h1>Dicta Nakdan {{ version }}</h1>
      <nav v-if="!isSimple">
        <router-link to="/">Nakdan Pro</router-link> |
        <router-link to="/nakdan/simple">Nakdan Simple</router-link>
      </nav>
    </header>
    <main>
      <router-view></router-view>
    </main>
  </div>
</template>

<script>
export default {
  name: 'App',
  props: {
    version: {
      type: String,
      default: 'Pro'
    }
  },
  computed: {
    isSimple() {
      return this.version.toLowerCase() === 'simple';
    }
  }
}
</script>

<style>
#app {
  font-family: 'Assistant', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: #2c3e50;
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

header {
  margin-bottom: 2rem;
  border-bottom: 1px solid #eee;
  padding-bottom: 1rem;
}

nav {
  padding: 1rem 0;
}

a {
  color: #2c3e50;
  text-decoration: none;
  margin: 0 0.5rem;
  font-weight: 600;
}

a.router-link-active {
  color: #42b983;
  border-bottom: 2px solid #42b983;
  padding-bottom: 0.5rem;
}
</style>
