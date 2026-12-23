package com.fieldflow.backend.auth;

import com.fieldflow.backend.user.Usuario;
import com.fieldflow.backend.user.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AppUserDetailsService implements UserDetailsService {

    private final UsuarioRepository usuarioRepository;

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        Usuario usuario = usuarioRepository
                .findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("usuario no encontrado"));

        if (!usuario.isActivo()) {
            throw new UsernameNotFoundException("usuario inactivo");
        }

        return new SessionUser(
                usuario.getId(),
                usuario.getEmail(),
                usuario.getNombre(),
                usuario.getTelefono(),
                usuario.getRol(),
                usuario.getPasswordHash());
    }
}
